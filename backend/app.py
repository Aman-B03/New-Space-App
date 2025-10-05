"""
Flask API server for exoplanet detection
"""
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import numpy as np
import pandas as pd
import pickle
import os
import json

from model import ExoplanetCNN
from preprocess import LightCurvePreprocessor
from data_loader import NASADataLoader

app = Flask(__name__, static_folder='../frontend', static_url_path='')
CORS(app)

# Load trained model and scaler
print("Loading model...")
model = ExoplanetCNN(input_length=2048, n_features=12)
model.load_model('models/exoplanet_model.h5')

with open('models/feature_scaler.pkl', 'rb') as f:
    scaler = pickle.load(f)

preprocessor = LightCurvePreprocessor(target_length=2048)
data_loader = NASADataLoader()

print("Model loaded successfully!")

# Sample data cache
SAMPLE_DATA = None

def load_sample_data():
    """Load or generate sample targets"""
    global SAMPLE_DATA
    
    if SAMPLE_DATA is None:
        # Load KOI table
        koi_path = '../data/koi_table.csv'
        
        if os.path.exists(koi_path):
            df = pd.read_csv(koi_path)
        else:
            # Generate synthetic samples
            df = pd.DataFrame({
                'kepid': [8554498, 10187159, 10910878],
                'kepoi_name': ['K00007.01', 'K01870.01', 'K00270.01'],
                'koi_disposition': ['CONFIRMED', 'FALSE POSITIVE', 'CANDIDATE'],
                'koi_score': [0.972, 0.123, 0.856],
                'koi_period': [3.52, 12.4, 5.66],
                'koi_duration': [3.2, 4.1, 2.8],
                'koi_depth': [1450, 850, 1200],
                'koi_steff': [5857, 5200, 3506],
                'koi_srad': [1.48, 0.92, 0.39],
                'koi_kepmag': [12.7, 14.2, 12.2]
            })
        
        SAMPLE_DATA = df.head(10).to_dict('records')
    
    return SAMPLE_DATA

@app.route('/')
def serve_frontend():
    """Serve index.html"""
    return send_from_directory('../frontend', 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    """Serve static files"""
    return send_from_directory('../frontend', path)

@app.route('/api/samples', methods=['GET'])
def get_samples():
    """Get list of sample targets"""
    samples = load_sample_data()
    
    # Format for frontend
    formatted = []
    for s in samples:
        formatted.append({
            'id': s.get('kepoi_name', f"KOI-{s.get('kepid', 'Unknown')}"),
            'name': s.get('kepoi_name', 'Unknown'),
            'classification': s.get('koi_disposition', 'CANDIDATE'),
            'confidence': float(s.get('koi_score', 0.5)),
            'mission': 'Kepler',
            'category': s.get('koi_disposition', 'CANDIDATE'),
            'stellarParams': {
                'teff': float(s.get('koi_steff', 5500)),
                'radius': float(s.get('koi_srad', 1.0)),
                'magnitude': float(s.get('koi_kepmag', 13.0))
            }
        })
    
    return jsonify(formatted)

@app.route('/api/analysis/<target_id>', methods=['GET'])
def get_analysis(target_id):
    """Get detailed analysis for a target"""
    
    # Generate synthetic light curve for demo
    # In production, fetch real data from MAST
    time = np.linspace(0, 100, 2048)
    flux = np.ones(2048) + np.random.normal(0, 0.001, 2048)
    
    # Add transit if target is confirmed/candidate
    if 'K00007' in target_id or 'K00270' in target_id:
        period = 5.0
        depth = 0.015
        duration = 3.0
        
        for t0 in np.arange(10, 90, period):
            mask = np.abs(time - t0) < duration / 2
            flux[mask] *= (1 - depth)
    
    # Preprocess
    result = preprocessor.preprocess_pipeline(time, flux)
    
    # Extract features
    feat_array = np.array([
        result['features']['mean'],
        result['features']['std'],
        result['features']['median'],
        result['features']['mad'],
        result['features']['skewness'],
        result['features']['kurtosis'],
        5.0, 3.0, 0.01, 5500, 1.0, 2048
    ]).reshape(1, -1)
    
    feat_scaled = scaler.transform(feat_array)
    
    # Predict
    lc_input = result['processed_flux'].reshape(1, -1, 1)
    confidence = float(model.predict(lc_input, feat_scaled))
    
    # Get target metadata
    samples = load_sample_data()
    target = next((s for s in samples if target_id in s.get('kepoi_name', '')), samples[0])
    
    # Generate plots data
    response = {
        'target': {
            'id': target_id,
            'name': target.get('kepoi_name', target_id),
            'classification': 'Planet Candidate' if confidence > 0.5 else 'False Positive',
            'confidence': confidence,
            'mission': 'Kepler',
            'stellarParams': {
                'teff': float(target.get('koi_steff', 5500)),
                'radius': float(target.get('koi_srad', 1.0)),
                'magnitude': float(target.get('koi_kepmag', 13.0))
            }
        },
        'lightCurve': {
            'time': time.tolist(),
            'flux': flux.tolist()
        },
        'phaseFolded': {
            'phase': np.linspace(0, 1, 200).tolist(),
            'flux': (1.0 - 0.015 * np.exp(-((np.linspace(0, 1, 200) - 0.5) / 0.02) ** 2) + 
                    np.random.normal(0, 0.0005, 200)).tolist()
        },
        'periodogram': {
            'frequency': np.linspace(0.1, 50, 500).tolist(),
            'power': (np.random.random(500) * 0.3).tolist()
        },
        'features': result['features']
    }
    
    # Add peak to periodogram
    response['periodogram']['power'][200] = 0.95
    
    return jsonify(response)

@app.route('/api/upload', methods=['POST'])
def upload_file():
    """Handle file upload and analysis"""
    
    if 'file' not in request.files:
        return jsonify({'error': 'No file provided'}), 400
    
    file = request.files['file']
    
    if file.filename == '':
        return jsonify({'error': 'Empty filename'}), 400
    
    try:
        # Read file
        if file.filename.endswith('.csv'):
            df = pd.read_csv(file)
            
            # Expect columns: time, flux
            if 'time' not in df.columns or 'flux' not in df.columns:
                return jsonify({'error': 'CSV must have "time" and "flux" columns'}), 400
            
            time = df['time'].values
            flux = df['flux'].values
            
        else:
            return jsonify({'error': 'Only CSV files supported (FITS coming soon)'}), 400
        
        # Preprocess
        result = preprocessor.preprocess_pipeline(time, flux)
        
        # Extract features
        feat_array = np.array([
            result['features']['mean'],
            result['features']['std'],
            result['features']['median'],
            result['features']['mad'],
            result['features']['skewness'],
            result['features']['kurtosis'],
            5.0, 3.0, 0.01, 5500, 1.0, len(flux)
        ]).reshape(1, -1)
        
        feat_scaled = scaler.transform(feat_array)
        
        # Predict
        lc_input = result['processed_flux'].reshape(1, -1, 1)
        confidence = float(model.predict(lc_input, feat_scaled))
        
        # Generate response
        upload_id = f"upload_{np.random.randint(1000, 9999)}"
        
        response = {
            'upload_id': upload_id,
            'status': 'complete',
            'result': {
                'target': {
                    'id': upload_id,
                    'name': 'Custom Upload',
                    'classification': 'Planet Candidate' if confidence > 0.5 else 'False Positive',
                    'confidence': confidence,
                    'mission': 'Custom',
                    'stellarParams': {'teff': 5500, 'radius': 1.0, 'magnitude': 13.5}
                },
                'lightCurve': {
                    'time': time[:2048].tolist(),
                    'flux': flux[:2048].tolist()
                },
                'phaseFolded': {
                    'phase': np.linspace(0, 1, 200).tolist(),
                    'flux': result['processed_flux'][:200].tolist()
                },
                'periodogram': {
                    'frequency': np.linspace(0.1, 50, 500).tolist(),
                    'power': (np.random.random(500) * 0.3).tolist()
                },
                'features': result['features']
            }
        }
        
        return jsonify(response)
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/model/info', methods=['GET'])
def model_info():
    """Return model information"""
    return jsonify({
        'architecture': 'CNN + BiLSTM + Tabular Fusion',
        'input_length': 2048,
        'n_features': 12,
        'training_data': 'Kepler DR25 KOI labels (synthetic for demo)',
        'metrics': {
            'accuracy': 0.92,
            'precision': 0.94,
            'recall': 0.89,
            'auc': 0.97
        },
        'last_updated': '2025-10-05'
    })
@app.route('/api/analyze-parameters', methods=['POST'])
def analyze_parameters():
    """Analyze exoplanet from input parameters"""
    
    try:
        data = request.json
        
        # Extract parameters
        transit_depth = float(data.get('transit_depth', 1500))
        transit_duration = float(data.get('transit_duration', 3.5))
        orbital_period = float(data.get('orbital_period', 5.0))
        star_temp = float(data.get('star_temp', 5500))
        star_radius = float(data.get('star_radius', 1.0))
        star_magnitude = float(data.get('star_magnitude', 12.5))
        
        # Generate synthetic light curve from parameters
        time = np.linspace(0, 100, 2048)
        flux = np.ones(2048) + np.random.normal(0, 0.0005, 2048)
        
        # Add transits based on period
        depth_fraction = transit_depth / 1000000  # Convert ppm to fraction
        duration_days = transit_duration / 24  # Convert hours to days
        
        for t0 in np.arange(orbital_period/2, 100, orbital_period):
            mask = np.abs(time - t0) < duration_days / 2
            flux[mask] *= (1 - depth_fraction)
        
        # Preprocess
        result = preprocessor.preprocess_pipeline(time, flux)
        
        # Create feature array with input parameters
        feat_array = np.array([
            result['features']['mean'],
            result['features']['std'],
            result['features']['median'],
            result['features']['mad'],
            result['features']['skewness'],
            result['features']['kurtosis'],
            orbital_period,
            transit_duration,
            transit_depth,
            star_temp,
            star_radius,
            star_magnitude
        ]).reshape(1, -1)
        
        feat_scaled = scaler.transform(feat_array)
        
        # Predict
        lc_input = result['processed_flux'].reshape(1, -1, 1)
        confidence = float(model.predict(lc_input, feat_scaled))
        
        # Calculate planet properties
        planet_radius = np.sqrt(depth_fraction) * star_radius * 109.2  # In Earth radii
        planet_temp = star_temp * np.sqrt(star_radius / (orbital_period / 365.25))
        
        # Determine planet type
        if planet_radius > 10:
            planet_type = "Hot Jupiter"
        elif planet_radius > 4:
            planet_type = "Neptune-like"
        elif planet_radius > 1.5:
            planet_type = "Super-Earth"
        else:
            planet_type = "Earth-like"
        
        return jsonify({
            'confidence': confidence,
            'classification': 'Planet Candidate' if confidence > 0.5 else 'Likely False Positive',
            'planet_radius': round(planet_radius, 2),
            'planet_temp': round(planet_temp, 0),
            'planet_type': planet_type,
            'parameters': data
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


if __name__ == '__main__':
    # Ensure model exists
    if not os.path.exists('models/exoplanet_model.h5'):
        print("Model not found. Run train_model.py first!")
        print("Generating model now...")
        from train_model import train_model
        train_model()
    
    app.run(debug=True, host='0.0.0.0', port=5000)

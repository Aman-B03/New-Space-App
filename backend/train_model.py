"""
Train the exoplanet detection model on NASA data
Run this once to create the trained model
"""
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
import pickle
import os

from data_loader import NASADataLoader
from preprocess import LightCurvePreprocessor
from model import ExoplanetCNN

def generate_synthetic_training_data(n_samples=1000):
    """
    Generate synthetic training data for quick model creation
    For production, replace with real NASA light curve downloads
    """
    print("Generating synthetic training data...")
    
    preprocessor = LightCurvePreprocessor(target_length=2048)
    
    X_lightcurves = []
    X_features = []
    y_labels = []
    
    for i in range(n_samples):
        # Create time array
        time = np.linspace(0, 100, 2048)
        
        # Base flux with noise
        flux = np.ones(2048) + np.random.normal(0, 0.001, 2048)
        
        # Label: 0 = no planet, 1 = planet
        label = i % 2  # Alternate for balance
        
        if label == 1:
            # Add transit signal
            period = np.random.uniform(2, 20)
            depth = np.random.uniform(0.005, 0.02)
            duration = np.random.uniform(2, 6)
            
            # Add periodic transits
            for t0 in np.arange(10, 90, period):
                transit_mask = np.abs(time - t0) < duration / 2
                flux[transit_mask] *= (1 - depth)
        
        # Preprocess
        result = preprocessor.preprocess_pipeline(time, flux, metadata={})
        
        X_lightcurves.append(result['processed_flux'])
        
        # Convert features dict to array
        feat_array = [
            result['features']['mean'],
            result['features']['std'],
            result['features']['median'],
            result['features']['mad'],
            result['features']['skewness'],
            result['features']['kurtosis'],
            result['features'].get('koi_period', 5.0),
            result['features'].get('koi_duration', 3.0),
            result['features'].get('koi_depth', 0.01),
            result['features'].get('koi_steff', 5500),
            result['features'].get('koi_srad', 1.0),
            result['features']['n_points']
        ]
        X_features.append(feat_array)
        y_labels.append(label)
    
    return np.array(X_lightcurves), np.array(X_features), np.array(y_labels)

def train_model():
    """Main training function"""
    
    print("=" * 60)
    print("Exoplanet Detection Model Training")
    print("=" * 60)
    
    # Generate or load training data
    X_lc, X_feat, y = generate_synthetic_training_data(n_samples=1000)
    
    print(f"\nDataset shapes:")
    print(f"  Light curves: {X_lc.shape}")
    print(f"  Features: {X_feat.shape}")
    print(f"  Labels: {y.shape}")
    print(f"  Positive class ratio: {y.mean():.2%}")
    
    # Train-validation split
    X_lc_train, X_lc_val, X_feat_train, X_feat_val, y_train, y_val = train_test_split(
        X_lc, X_feat, y, test_size=0.2, random_state=42, stratify=y
    )
    
    # Normalize features
    scaler = StandardScaler()
    X_feat_train = scaler.fit_transform(X_feat_train)
    X_feat_val = scaler.transform(X_feat_val)
    
    # Save scaler
    os.makedirs('models', exist_ok=True)
    with open('models/feature_scaler.pkl', 'wb') as f:
        pickle.dump(scaler, f)
    
    # Build and train model
    print("\nBuilding model...")
    model = ExoplanetCNN(input_length=2048, n_features=12)
    model.build_model()
    model.model.summary()
    
    print("\nTraining model...")
    history = model.train(
        X_lc_train, X_feat_train, y_train,
        X_lc_val, X_feat_val, y_val,
        epochs=30,
        batch_size=32
    )
    
    # Evaluate
    print("\nEvaluating on validation set...")
    results = model.model.evaluate(
        [X_lc_val, X_feat_val],
        y_val,
        verbose=0
    )
    
    print("\nValidation Results:")
    for name, value in zip(model.model.metrics_names, results):
        print(f"  {name}: {value:.4f}")
    
    # Save model
    model.save_model('models/exoplanet_model.h5')
    
    print("\nTraining complete!")
    print("Model saved to models/exoplanet_model.h5")
    print("Scaler saved to models/feature_scaler.pkl")
    
    return model

if __name__ == "__main__":
    train_model()

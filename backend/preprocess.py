"""
Preprocess light curves for ML model input
"""
import numpy as np
from scipy import signal, interpolate, stats
from scipy.ndimage import median_filter
import pandas as pd

class LightCurvePreprocessor:
    """Preprocess and extract features from light curves"""
    
    def __init__(self, target_length=2048):
        self.target_length = target_length
    
    def normalize_flux(self, flux):
        """Normalize flux to zero mean and unit variance"""
        flux = np.array(flux)
        flux = flux - np.nanmedian(flux)
        std = np.nanstd(flux)
        if std > 0:
            flux = flux / std
        return flux
    
    def remove_outliers(self, flux, threshold=5.0):
        """Remove outliers using sigma clipping"""
        flux = np.array(flux)
        median = np.nanmedian(flux)
        mad = np.nanmedian(np.abs(flux - median))
        
        if mad == 0:
            return flux
        
        modified_z_scores = 0.6745 * (flux - median) / mad
        flux[np.abs(modified_z_scores) > threshold] = median
        
        return flux
    
    def detrend(self, time, flux, window_length=101):
        """Remove long-term trends using median filter"""
        flux = np.array(flux)
        
        # Apply median filter to capture trend
        if len(flux) > window_length:
            trend = median_filter(flux, size=window_length)
            detrended = flux - trend + np.nanmedian(flux)
        else:
            detrended = flux - np.nanmean(flux) + np.nanmedian(flux)
        
        return detrended
    
    def interpolate_gaps(self, time, flux):
        """Fill gaps using linear interpolation"""
        time = np.array(time)
        flux = np.array(flux)
        
        # Find valid data points
        valid = ~np.isnan(flux) & ~np.isnan(time)
        
        if np.sum(valid) < 2:
            return time, flux
        
        # Interpolate
        f = interpolate.interp1d(
            time[valid], 
            flux[valid], 
            kind='linear',
            fill_value='extrapolate'
        )
        
        flux_interp = f(time)
        
        return time, flux_interp
    
    def pad_or_truncate(self, flux, target_length=None):
        """Pad or truncate flux to target length"""
        if target_length is None:
            target_length = self.target_length
        
        flux = np.array(flux)
        
        if len(flux) > target_length:
            # Truncate
            return flux[:target_length]
        elif len(flux) < target_length:
            # Pad with median
            pad_width = target_length - len(flux)
            pad_value = np.nanmedian(flux)
            return np.pad(flux, (0, pad_width), constant_values=pad_value)
        
        return flux
    
    def compute_periodogram(self, time, flux):
        """Compute Lomb-Scargle periodogram"""
        time = np.array(time)
        flux = np.array(flux)
        
        # Remove NaN values
        valid = ~np.isnan(flux) & ~np.isnan(time)
        time = time[valid]
        flux = flux[valid]
        
        if len(time) < 10:
            return None
        
        # Compute periodogram
        frequency, power = signal.lombscargle(time, flux - np.mean(flux))
        
        return {
            'frequency': frequency,
            'power': power,
            'peak_period': 1.0 / frequency[np.argmax(power)] if len(frequency) > 0 else 0
        }
    
    def extract_features(self, time, flux, metadata=None):
        """Extract tabular features for ML model"""
        flux = np.array(flux)
        
        # Remove NaN values for calculations
        valid_flux = flux[~np.isnan(flux)]
        
        if len(valid_flux) == 0:
            # Return default features if no valid data
            return {
                'mean': 0.0,
                'std': 0.0,
                'median': 0.0,
                'mad': 0.0,
                'skewness': 0.0,
                'kurtosis': 0.0,
                'n_points': 0
            }
        
        # Calculate statistics using scipy.stats
        features = {
            'mean': float(np.mean(valid_flux)),
            'std': float(np.std(valid_flux)),
            'median': float(np.median(valid_flux)),
            'mad': float(np.median(np.abs(valid_flux - np.median(valid_flux)))),
            'skewness': float(stats.skew(valid_flux)),
            'kurtosis': float(stats.kurtosis(valid_flux)),
            'n_points': len(flux)
        }
        
        # Add metadata features if available
        if metadata:
            for key in ['koi_period', 'koi_duration', 'koi_depth', 'koi_steff', 'koi_srad']:
                if key in metadata:
                    features[key] = float(metadata[key]) if pd.notna(metadata[key]) else 0.0
        
        return features
    
    def preprocess_pipeline(self, time, flux, metadata=None):
        """
        Full preprocessing pipeline for training/inference
        Returns normalized array ready for CNN
        """
        # Step 1: Remove outliers
        flux = self.remove_outliers(flux)
        
        # Step 2: Interpolate gaps
        time, flux = self.interpolate_gaps(time, flux)
        
        # Step 3: Detrend
        flux = self.detrend(time, flux)
        
        # Step 4: Normalize
        flux = self.normalize_flux(flux)
        
        # Step 5: Pad/truncate
        flux = self.pad_or_truncate(flux)
        
        # Step 6: Extract features
        features = self.extract_features(time, flux, metadata)
        
        return {
            'processed_flux': flux,
            'features': features
        }


# Test the preprocessor
if __name__ == "__main__":
    print("Testing Light Curve Preprocessor...\n")
    
    # Generate test data
    time = np.linspace(0, 100, 2048)
    flux = np.ones(2048) + np.random.normal(0, 0.01, 2048)
    
    # Add transit
    for t0 in [25, 50, 75]:
        mask = np.abs(time - t0) < 2
        flux[mask] *= 0.98
    
    # Test preprocessing
    preprocessor = LightCurvePreprocessor()
    result = preprocessor.preprocess_pipeline(time, flux)
    
    print("Preprocessing complete!")
    print(f"Processed flux shape: {result['processed_flux'].shape}")
    print(f"Features: {result['features']}")

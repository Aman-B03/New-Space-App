"""
Download and prepare Kepler/TESS data from NASA Exoplanet Archive
SIMPLIFIED VERSION - No lightkurve dependency
"""
import pandas as pd
import numpy as np
import requests
import os

class NASADataLoader:
    """Download KOI, TOI tables from NASA Exoplanet Archive"""
    
    def __init__(self, data_dir='../data'):
        self.data_dir = data_dir
        os.makedirs(data_dir, exist_ok=True)
        
        self.koi_url = "https://exoplanetarchive.ipac.caltech.edu/TAP/sync"
        self.toi_url = "https://exoplanetarchive.ipac.caltech.edu/TAP/sync"
        
    def download_koi_table(self):
        """Download Kepler Objects of Interest (KOI) cumulative table"""
        print("Downloading KOI cumulative table...")
        
        query = """
        SELECT kepid, kepoi_name, koi_disposition, koi_score, 
               koi_period, koi_time0bk, koi_duration, koi_depth,
               koi_prad, koi_teq, koi_steff, koi_srad, koi_kepmag
        FROM cumulative
        WHERE koi_disposition IS NOT NULL
        LIMIT 100
        """
        
        params = {
            'query': query,
            'format': 'csv'
        }
        
        try:
            response = requests.get(self.koi_url, params=params, timeout=60)
            response.raise_for_status()
            
            filepath = os.path.join(self.data_dir, 'koi_table.csv')
            with open(filepath, 'w') as f:
                f.write(response.text)
            
            df = pd.read_csv(filepath)
            print(f"✓ Downloaded {len(df)} KOI entries")
            return df
            
        except Exception as e:
            print(f"⚠ Error downloading KOI table: {e}")
            print("⚠ Using dummy data for demo...")
            return self._generate_dummy_koi_table()
    
    def download_toi_table(self):
        """Download TESS Objects of Interest (TOI) table"""
        print("Downloading TOI table...")
        
        query = """
        SELECT tid, toi, toipfx, tfopwg_disp, 
               pl_orbper, pl_trandur, pl_trandep, pl_rade,
               st_tmag, st_teff, st_rad
        FROM toi
        WHERE tfopwg_disp IS NOT NULL
        LIMIT 100
        """
        
        params = {
            'query': query,
            'format': 'csv'
        }
        
        try:
            response = requests.get(self.toi_url, params=params, timeout=60)
            response.raise_for_status()
            
            filepath = os.path.join(self.data_dir, 'toi_table.csv')
            with open(filepath, 'w') as f:
                f.write(response.text)
            
            df = pd.read_csv(filepath)
            print(f"✓ Downloaded {len(df)} TOI entries")
            return df
            
        except Exception as e:
            print(f"⚠ Error downloading TOI table: {e}")
            return None
    
    def _generate_dummy_koi_table(self):
        """Generate dummy KOI data for testing"""
        print("Generating dummy KOI data...")
        return pd.DataFrame({
            'kepid': [8554498, 10187159, 10910878, 9579641, 11512246, 
                     8866102, 9347899, 10024862, 11304958, 9631995],
            'kepoi_name': ['K00007.01', 'K01870.01', 'K00270.01', 'K00123.01', 'K00456.01',
                          'K00789.01', 'K00234.01', 'K00567.01', 'K00890.01', 'K00345.01'],
            'koi_disposition': ['CONFIRMED', 'FALSE POSITIVE', 'CANDIDATE', 'CONFIRMED', 'CANDIDATE',
                               'CONFIRMED', 'FALSE POSITIVE', 'CONFIRMED', 'FALSE POSITIVE', 'CANDIDATE'],
            'koi_score': [0.972, 0.123, 0.856, 0.945, 0.782, 0.891, 0.234, 0.923, 0.156, 0.801],
            'koi_period': [3.52, 12.4, 5.66, 7.89, 4.21, 6.34, 9.12, 5.45, 11.23, 4.67],
            'koi_duration': [3.2, 4.1, 2.8, 3.5, 2.9, 3.3, 4.2, 3.1, 3.9, 2.7],
            'koi_depth': [1450, 850, 1200, 1600, 1100, 1350, 920, 1550, 780, 1180],
            'koi_steff': [5857, 5200, 3506, 6100, 5400, 5650, 5100, 5900, 5300, 5500],
            'koi_srad': [1.48, 0.92, 0.39, 1.2, 1.0, 1.35, 0.95, 1.15, 0.88, 1.05],
            'koi_kepmag': [12.7, 14.2, 12.2, 13.1, 12.9, 13.5, 14.5, 12.8, 14.0, 13.2],
            'koi_time0bk': [131.5, 145.2, 138.7, 142.3, 135.9, 140.1, 147.8, 136.4, 149.2, 139.5],
            'koi_prad': [1.8, 0.9, 1.2, 2.1, 1.5, 1.7, 1.0, 2.0, 0.85, 1.4],
            'koi_teq': [1250, 980, 1100, 1400, 1180, 1220, 1020, 1350, 960, 1150]
        })
    
    def download_light_curve(self, target_id, mission='Kepler'):
        """
        Generate synthetic light curve for demo
        (Real MAST download requires lightkurve - can add later if needed)
        """
        print(f"Generating synthetic light curve for {target_id}...")
        
        # Generate realistic light curve
        time = np.linspace(0, 100, 2048)
        
        # Base flux with realistic noise
        flux = np.ones(2048) + np.random.normal(0, 0.001, 2048)
        
        # Add stellar variability (slowly varying)
        variability = 0.002 * np.sin(2 * np.pi * time / 25)
        flux += variability
        
        # Add transit signal
        period = np.random.uniform(3, 15)
        depth = np.random.uniform(0.005, 0.02)
        duration = np.random.uniform(2, 5)
        
        # Multiple transits
        for t0 in np.arange(period/2, 100, period):
            # Gaussian-shaped transit
            transit_model = depth * np.exp(-((time - t0) / (duration/4))**2)
            flux -= transit_model
        
        return {
            'time': time,
            'flux': flux,
            'flux_err': np.ones(2048) * 0.001,
            'target_id': target_id,
            'mission': mission
        }
    
    def prepare_training_set(self, n_samples=500):
        """Prepare balanced training set"""
        print("\n" + "="*60)
        print("PREPARING TRAINING DATASET")
        print("="*60)
        
        koi_df = self.download_koi_table()
        if koi_df is None or len(koi_df) == 0:
            print("⚠ No data available, using dummy dataset")
            koi_df = self._generate_dummy_koi_table()
        
        # Filter confirmed planets and false positives
        confirmed = koi_df[koi_df['koi_disposition'] == 'CONFIRMED']
        false_pos = koi_df[koi_df['koi_disposition'] == 'FALSE POSITIVE']
        
        print(f"\nAvailable data:")
        print(f"  - Confirmed planets: {len(confirmed)}")
        print(f"  - False positives: {len(false_pos)}")
        
        # Balance classes
        n_per_class = min(n_samples // 2, len(confirmed), len(false_pos))
        
        if n_per_class < 5:
            print("⚠ Not enough data, using full dummy dataset")
            koi_df = self._generate_dummy_koi_table()
            confirmed = koi_df[koi_df['koi_disposition'] == 'CONFIRMED']
            false_pos = koi_df[koi_df['koi_disposition'] == 'FALSE POSITIVE']
            n_per_class = min(len(confirmed), len(false_pos))
        
        confirmed_sample = confirmed.sample(n=n_per_class, random_state=42)
        false_pos_sample = false_pos.sample(n=n_per_class, random_state=42)
        
        training_targets = pd.concat([confirmed_sample, false_pos_sample])
        
        # Save metadata
        filepath = os.path.join(self.data_dir, 'training_targets.csv')
        training_targets.to_csv(filepath, index=False)
        
        print(f"\n✓ Training set prepared:")
        print(f"  - {n_per_class} confirmed planets")
        print(f"  - {n_per_class} false positives")
        print(f"  - Total: {len(training_targets)} targets")
        print(f"  - Saved to: {filepath}")
        print("="*60 + "\n")
        
        return training_targets

# Test when run directly
if __name__ == "__main__":
    print("Testing NASA Data Loader...\n")
    loader = NASADataLoader()
    
    # Test KOI download
    koi_df = loader.download_koi_table()
    if koi_df is not None:
        print(f"\nKOI table columns: {list(koi_df.columns)}")
        print(f"First few rows:\n{koi_df.head()}")
    
    # Test light curve generation
    lc = loader.download_light_curve('K00007.01')
    print(f"\nLight curve generated:")
    print(f"  - Time points: {len(lc['time'])}")
    print(f"  - Flux range: [{lc['flux'].min():.4f}, {lc['flux'].max():.4f}]")
    
    # Test training set preparation
    training_set = loader.prepare_training_set(n_samples=20)

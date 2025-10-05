"""
CNN + LSTM Hybrid Model for Exoplanet Detection
Architecture inspired by ExoMiner and recent papers
"""
import numpy as np
import tensorflow as tf
from tensorflow import keras
from tensorflow.keras import layers, models
import pickle

class ExoplanetCNN:
    """Hybrid CNN-LSTM model for exoplanet classification"""
    
    def __init__(self, input_length=2048, n_features=12):
        self.input_length = input_length
        self.n_features = n_features
        self.model = None
        self.history = None
    
    def build_model(self):
        """Build dual-path CNN + tabular feature fusion model"""
        
        # Path 1: CNN for light curve time series
        light_curve_input = layers.Input(shape=(self.input_length, 1), name='light_curve')
        
        # Conv block 1
        x = layers.Conv1D(32, 7, activation='relu', padding='same')(light_curve_input)
        x = layers.BatchNormalization()(x)
        x = layers.MaxPooling1D(2)(x)
        x = layers.Dropout(0.2)(x)
        
        # Conv block 2
        x = layers.Conv1D(64, 5, activation='relu', padding='same')(x)
        x = layers.BatchNormalization()(x)
        x = layers.MaxPooling1D(2)(x)
        x = layers.Dropout(0.2)(x)
        
        # Conv block 3
        x = layers.Conv1D(128, 3, activation='relu', padding='same')(x)
        x = layers.BatchNormalization()(x)
        x = layers.MaxPooling1D(2)(x)
        x = layers.Dropout(0.3)(x)
        
        # Bidirectional LSTM for temporal patterns
        x = layers.Bidirectional(layers.LSTM(64, return_sequences=False))(x)
        x = layers.Dropout(0.3)(x)
        
        # Dense layers
        x = layers.Dense(128, activation='relu')(x)
        cnn_output = layers.Dropout(0.3)(x)
        
        # Path 2: Tabular features
        feature_input = layers.Input(shape=(self.n_features,), name='features')
        f = layers.Dense(64, activation='relu')(feature_input)
        f = layers.BatchNormalization()(f)
        f = layers.Dropout(0.2)(f)
        f = layers.Dense(32, activation='relu')(f)
        feature_output = layers.Dropout(0.2)(f)
        
        # Fusion layer
        merged = layers.concatenate([cnn_output, feature_output])
        merged = layers.Dense(64, activation='relu')(merged)
        merged = layers.Dropout(0.3)(merged)
        merged = layers.Dense(32, activation='relu')(merged)
        
        # Output layer
        output = layers.Dense(1, activation='sigmoid', name='classification')(merged)
        
        # Build model
        self.model = models.Model(
            inputs=[light_curve_input, feature_input],
            outputs=output
        )
        
        # Compile
        self.model.compile(
            optimizer=keras.optimizers.Adam(learning_rate=0.001),
            loss='binary_crossentropy',
            metrics=['accuracy', 
                    keras.metrics.Precision(name='precision'),
                    keras.metrics.Recall(name='recall'),
                    keras.metrics.AUC(name='auc')]
        )
        
        return self.model
    
    def train(self, X_lc_train, X_feat_train, y_train, 
              X_lc_val, X_feat_val, y_val,
              epochs=50, batch_size=32):
        """Train the model"""
        
        if self.model is None:
            self.build_model()
        
        # Callbacks
        callbacks = [
            keras.callbacks.EarlyStopping(
                monitor='val_loss',
                patience=10,
                restore_best_weights=True
            ),
            keras.callbacks.ReduceLROnPlateau(
                monitor='val_loss',
                factor=0.5,
                patience=5,
                min_lr=1e-6
            )
        ]
        
        # Train
        self.history = self.model.fit(
            [X_lc_train, X_feat_train],
            y_train,
            validation_data=([X_lc_val, X_feat_val], y_val),
            epochs=epochs,
            batch_size=batch_size,
            callbacks=callbacks,
            verbose=1
        )
        
        return self.history
    
    def predict(self, light_curve, features):
        """Make prediction on new data"""
        
        # Ensure correct shapes
        if len(light_curve.shape) == 1:
            light_curve = light_curve.reshape(1, -1, 1)
        elif len(light_curve.shape) == 2:
            light_curve = light_curve.reshape(light_curve.shape[0], -1, 1)
        
        if len(features.shape) == 1:
            features = features.reshape(1, -1)
        
        # Predict
        prob = self.model.predict([light_curve, features], verbose=0)
        
        return prob[0][0] if prob.shape[0] == 1 else prob.flatten()
    
    def save_model(self, filepath='models/exoplanet_model.h5'):
        """Save trained model"""
        import os
        os.makedirs(os.path.dirname(filepath), exist_ok=True)
        self.model.save(filepath)
        print(f"Model saved to {filepath}")
    
    def load_model(self, filepath='models/exoplanet_model.h5'):
        """Load trained model"""
        self.model = keras.models.load_model(filepath)
        print(f"Model loaded from {filepath}")
        return self.model

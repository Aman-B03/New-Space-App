/**
 * File upload functionality for light curve CSV files
 */

let selectedFile = null;
let uploadOptions = {
    detrending: 'auto',
    minPeriod: 0.5,
    maxPeriod: 50,
    threshold: 7.0
};

document.addEventListener('DOMContentLoaded', () => {
    setupDropzone();
    setupOptions();
});

function setupDropzone() {
    const dropzone = document.getElementById('dropzone');
    const fileInput = document.getElementById('file-input');

    // Click to browse
    dropzone.addEventListener('click', () => {
        fileInput.click();
    });

    // File selected via input
    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            handleFile(e.target.files[0]);
        }
    });

    // Drag and drop
    dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.classList.add('active');
    });

    dropzone.addEventListener('dragleave', () => {
        dropzone.classList.remove('active');
    });

    dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('active');
        
        if (e.dataTransfer.files.length > 0) {
            handleFile(e.dataTransfer.files[0]);
        }
    });
}

async function handleFile(file) {
    // Validate file
    const validExtensions = ['.csv'];
    const fileExt = '.' + file.name.split('.').pop().toLowerCase();
    
    if (!validExtensions.includes(fileExt)) {
        showErrorMessage('Invalid file type. Please upload a CSV file.');
        return;
    }

    if (file.size > 50 * 1024 * 1024) {
        showErrorMessage('File too large. Maximum size is 50 MB.');
        return;
    }

    selectedFile = file;
    
    // Try to preview the file
    try {
        const preview = await previewCSV(file);
        displayFileInfo(file, preview);
        hideErrorMessage();
        document.getElementById('analyze-btn').disabled = false;
    } catch (error) {
        showErrorMessage('Could not read file. Please check the format.');
        selectedFile = null;
    }
}

async function previewCSV(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        
        reader.onload = (e) => {
            const text = e.target.result;
            const lines = text.split('\n').slice(0, 5); // First 5 lines
            
            // Check if it has time and flux columns
            const header = lines[0].toLowerCase();
            if (!header.includes('time') || !header.includes('flux')) {
                reject('Missing required columns (time, flux)');
                return;
            }
            
            resolve({
                header: lines[0],
                rows: lines.length - 1,
                preview: lines.slice(1, 3).join('\n')
            });
        };
        
        reader.onerror = () => reject('Could not read file');
        reader.readAsText(file.slice(0, 5000)); // Read first 5KB
    });
}

function displayFileInfo(file, preview) {
    const fileInfo = document.getElementById('file-info');
    const fileName = document.getElementById('file-name');
    const fileSize = document.getElementById('file-size');
    const filePreview = document.getElementById('file-preview');
    
    fileName.textContent = `📄 ${file.name}`;
    fileSize.textContent = `Size: ${(file.size / 1024).toFixed(1)} KB`;
    filePreview.innerHTML = `
        <details style="margin-top: 0.5rem;">
            <summary style="cursor: pointer; color: var(--accent); font-size: 0.875rem;">View preview</summary>
            <pre style="margin-top: 0.5rem; padding: 0.5rem; background-color: var(--card); border-radius: 0.25rem; overflow-x: auto; font-size: 0.75rem;">${preview.header}\n${preview.preview}</pre>
        </details>
    `;
    
    fileInfo.style.display = 'block';
}

function clearFile() {
    selectedFile = null;
    document.getElementById('file-input').value = '';
    document.getElementById('file-info').style.display = 'none';
    document.getElementById('analyze-btn').disabled = true;
    hideErrorMessage();
}

function setupOptions() {
    document.getElementById('opt-detrending').addEventListener('change', (e) => {
        uploadOptions.detrending = e.target.value;
    });

    document.getElementById('opt-threshold').addEventListener('change', (e) => {
        uploadOptions.threshold = parseFloat(e.target.value);
    });

    document.getElementById('opt-minperiod').addEventListener('change', (e) => {
        uploadOptions.minPeriod = parseFloat(e.target.value);
    });

    document.getElementById('opt-maxperiod').addEventListener('change', (e) => {
        uploadOptions.maxPeriod = parseFloat(e.target.value);
    });
}

async function startAnalysis() {
    if (!selectedFile) {
        showErrorMessage('Please select a file first.');
        return;
    }

    // Hide upload UI, show processing UI
    document.getElementById('upload-section').style.display = 'none';
    document.getElementById('processing-section').style.display = 'block';

    try {
        // Simulate processing stages
        const stages = [
            { name: '📤 Uploading file', duration: 800 },
            { name: '🧹 Cleaning data', duration: 1200 },
            { name: '🔍 Searching for transits', duration: 1500 },
            { name: '📊 Extracting features', duration: 800 },
            { name: '🤖 Running AI classification', duration: 700 }
        ];

        let progress = 0;
        const progressBar = document.getElementById('progress-fill');
        const progressText = document.getElementById('progress-text');

        for (let i = 0; i < stages.length; i++) {
            const stage = stages[i];
            
            // Update current stage
            updateStageStatus(i, 'processing');
            progressText.textContent = stage.name;

            // Animate progress
            const targetProgress = ((i + 1) / stages.length) * 100;
            await animateProgress(progressBar, progress, targetProgress, stage.duration);
            progress = targetProgress;

            // Mark stage complete
            updateStageStatus(i, 'complete');
        }

        // Upload file to API
        const result = await API.uploadFile(selectedFile, uploadOptions);

        // Display results
        displayResults(result);

    } catch (error) {
        console.error('Upload error:', error);
        showProcessingError(error.message || 'Analysis failed. Please check your file format and try again.');
    }
}

function animateProgress(element, from, to, duration) {
    return new Promise(resolve => {
        const startTime = Date.now();
        const diff = to - from;

        function update() {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const current = from + (diff * progress);

            element.style.width = `${current}%`;

            if (progress < 1) {
                requestAnimationFrame(update);
            } else {
                resolve();
            }
        }

        update();
    });
}

function updateStageStatus(stageIndex, status) {
    const stages = document.querySelectorAll('.stage-item');
    if (stages[stageIndex]) {
        const icon = stages[stageIndex].querySelector('.stage-icon');
        const text = stages[stageIndex].querySelector('.stage-text');

        if (status === 'processing') {
            icon.innerHTML = '<div class="spinner" style="width: 1.25rem; height: 1.25rem; border-width: 2px;"></div>';
            text.style.color = 'var(--accent)';
        } else if (status === 'complete') {
            icon.innerHTML = `
                <svg style="width: 1.25rem; height: 1.25rem; color: var(--success);" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                </svg>
            `;
            text.style.color = 'var(--success)';
        }
    }
}

function displayResults(result) {
    const data = result.result || result;
    const isExoplanet = data.target.confidence > 0.5;
    const confidence = (data.target.confidence * 100).toFixed(1);
    
    const resultsHTML = `
        <div class="card" style="text-align: center; padding: 3rem;">
            ${isExoplanet ? `
                <div style="font-size: 5rem; margin-bottom: 1rem;">🪐</div>
                <h1 style="color: var(--success); margin-bottom: 1rem;">Exoplanet Signal Detected!</h1>
                <p style="font-size: 1.25rem; color: var(--gray); margin-bottom: 2rem;">
                    Our AI found a <strong style="color: var(--success);">${confidence}% match</strong> with confirmed exoplanet transit patterns.
                </p>
            ` : `
                <div style="font-size: 5rem; margin-bottom: 1rem;">⭐</div>
                <h1 style="color: var(--warning); margin-bottom: 1rem;">No Clear Planet Signal</h1>
                <p style="font-size: 1.25rem; color: var(--gray); margin-bottom: 2rem;">
                    Confidence: <strong style="color: var(--warning);">${confidence}%</strong>. 
                    This might be stellar variability or a false positive.
                </p>
            `}
            
            <div style="max-width: 600px; margin: 0 auto 2rem;">
                <div class="progress-bar" style="height: 2rem;">
                    <div class="progress-fill" style="width: ${confidence}%; background-color: ${isExoplanet ? 'var(--success)' : 'var(--warning)'};"></div>
                </div>
            </div>

            <p class="text-gray" style="margin-bottom: 2rem;">
                ${isExoplanet 
                    ? 'The transit pattern, depth, and periodicity match known exoplanet characteristics!' 
                    : 'The signal doesn\'t strongly match typical exoplanet transits. Consider reviewing the data quality or trying different parameters.'}
            </p>

            <div style="display: flex; gap: 1rem; justify-content: center; flex-wrap: wrap;">
                <button class="btn btn-primary" onclick="window.location.href='demo.html'">
                    📊 View Detailed Analysis
                </button>
                <button class="btn btn-secondary" onclick="retryUpload()">
                    🔄 Upload Another File
                </button>
            </div>
        </div>
    `;
    
    const resultsSection = document.getElementById('results-section');
    resultsSection.innerHTML = resultsHTML;
    resultsSection.style.display = 'block';
    
    document.getElementById('processing-section').style.display = 'none';
}

function showProcessingError(message) {
    const processingSection = document.getElementById('processing-section');
    processingSection.innerHTML = `
        <div class="card" style="background-color: rgba(239, 68, 68, 0.2); border: 2px solid var(--error); text-align: center; padding: 3rem;">
            <svg style="width: 4rem; height: 4rem; color: var(--error); margin: 0 auto 1rem;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
            <h2 style="color: var(--error); margin-bottom: 1rem;">Processing Failed</h2>
            <p class="text-gray" style="font-size: 1.125rem;">${message}</p>
            <button class="btn btn-primary" onclick="retryUpload()" style="margin-top: 2rem;">
                🔄 Try Again
            </button>
        </div>
    `;
}

function retryUpload() {
    document.getElementById('upload-section').style.display = 'block';
    document.getElementById('processing-section').style.display = 'none';
    document.getElementById('results-section').style.display = 'none';
    clearFile();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function showErrorMessage(message) {
    const errorDiv = document.getElementById('error-message');
    if (errorDiv) {
        errorDiv.innerHTML = `
            <div style="display: flex; align-items: center; gap: 0.5rem; padding: 1rem; background-color: rgba(239, 68, 68, 0.2); border: 1px solid var(--error); border-radius: 0.5rem; margin-top: 1rem;">
                <svg style="width: 1.25rem; height: 1.25rem; color: var(--error); flex-shrink: 0;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                </svg>
                <span style="color: var(--error);">${message}</span>
            </div>
        `;
        errorDiv.style.display = 'block';
    }
}

function hideErrorMessage() {
    const errorDiv = document.getElementById('error-message');
    if (errorDiv) {
        errorDiv.style.display = 'none';
    }
}

function downloadSampleData() {
    // Generate sample CSV
    const csvContent = `time,flux,flux_err
0.0,1.0000,0.0010
0.02,0.9998,0.0010
0.04,1.0001,0.0010
0.06,0.9999,0.0010
0.08,1.0002,0.0010
5.0,0.9850,0.0010
5.02,0.9845,0.0010
5.04,0.9848,0.0010
5.06,0.9851,0.0010
5.08,1.0000,0.0010
10.0,1.0001,0.0010
10.02,0.9999,0.0010`;
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sample_lightcurve.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
}

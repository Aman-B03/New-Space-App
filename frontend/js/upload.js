/**
 * Upload page functionality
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

function handleFile(file) {
    // Validate file
    const validExtensions = ['.csv', '.fits'];
    const fileExt = '.' + file.name.split('.').pop().toLowerCase();
    
    if (!validExtensions.includes(fileExt)) {
        showErrorMessage('Invalid file type. Please upload a CSV or FITS file.');
        return;
    }

    if (file.size > 50 * 1024 * 1024) {
        showErrorMessage('File too large. Maximum size is 50 MB.');
        return;
    }

    selectedFile = file;
    updateDropzoneUI();
    hideErrorMessage();
}

function updateDropzoneUI() {
    const dropzone = document.getElementById('dropzone');
    
    dropzone.innerHTML = `
        <svg class="dropzone-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24" style="color: var(--success);">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
        </svg>
        <p style="font-weight: 600;">${selectedFile.name}</p>
        <p class="text-gray" style="font-size: 0.875rem;">${(selectedFile.size / 1024).toFixed(1)} KB</p>
        <button class="btn btn-secondary" style="margin-top: 1rem;" onclick="clearFile()">
            Choose Different File
        </button>
    `;
}

function clearFile() {
    selectedFile = null;
    resetDropzoneUI();
}

function resetDropzoneUI() {
    const dropzone = document.getElementById('dropzone');
    
    dropzone.innerHTML = `
        <svg class="dropzone-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path>
        </svg>
        <p style="font-size: 1.125rem; margin-bottom: 0.5rem;">Drop FITS or CSV file here, or click to browse</p>
        <p class="text-gray" style="font-size: 0.875rem;">Maximum file size: 50 MB</p>
    `;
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
            { name: 'Uploading file', duration: 500 },
            { name: 'Detrending light curve', duration: 800 },
            { name: 'Running transit search', duration: 1200 },
            { name: 'Extracting features', duration: 600 },
            { name: 'Classifying with AI model', duration: 400 }
        ];

        let progress = 0;
        const progressBar = document.getElementById('progress-fill');
        const progressText = document.getElementById('progress-text');
        const stagesList = document.getElementById('stages-list');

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

        // Redirect to results
        setTimeout(() => {
            window.location.href = 'demo.html';
        }, 1000);

    } catch (error) {
        console.error('Upload error:', error);
        showProcessingError(error.message);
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

function showProcessingError(message) {
    const processingSection = document.getElementById('processing-section');
    processingSection.innerHTML = `
        <div class="card" style="background-color: rgba(239, 68, 68, 0.2); border: 2px solid var(--error); text-align: center; padding: 3rem;">
            <svg style="width: 4rem; height: 4rem; color: var(--error); margin: 0 auto 1rem;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
            <h2 style="color: var(--error); margin-bottom: 1rem;">Processing Failed</h2>
            <p class="text-gray">${message}</p>
            <button class="btn btn-primary" style="margin-top: 2rem;" onclick="retryUpload()">
                Try Again
            </button>
        </div>
    `;
}

function retryUpload() {
    document.getElementById('upload-section').style.display = 'block';
    document.getElementById('processing-section').style.display = 'none';
    clearFile();
}

function showErrorMessage(message) {
    const errorDiv = document.getElementById('error-message');
    if (errorDiv) {
        errorDiv.innerHTML = `
            <div style="display: flex; align-items: center; gap: 0.5rem; padding: 1rem; background-color: rgba(239, 68, 68, 0.2); border: 1px solid var(--error); border-radius: 0.5rem; margin-top: 1rem;">
                <svg style="width: 1.25rem; height: 1.25rem; color: var(--error);" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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

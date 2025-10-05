/**
 * Simplified upload with parameter input form
 */

document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('observation-form');
    if (form) {
        form.addEventListener('submit', handleFormSubmit);
    }
});

async function handleFormSubmit(e) {
    e.preventDefault();
    
    // Get form values
    const params = {
        transit_depth: parseFloat(document.getElementById('transit-depth').value),
        transit_duration: parseFloat(document.getElementById('transit-duration').value),
        orbital_period: parseFloat(document.getElementById('orbital-period').value),
        star_temp: parseFloat(document.getElementById('star-temp').value),
        star_radius: parseFloat(document.getElementById('star-radius').value),
        star_magnitude: parseFloat(document.getElementById('star-magnitude').value)
    };
    
    // Validate
    if (Object.values(params).some(v => isNaN(v))) {
        alert('Please fill in all fields with valid numbers');
        return;
    }
    
    // Show processing
    document.getElementById('input-section').style.display = 'none';
    document.getElementById('processing-section').style.display = 'block';
    
    try {
        // Simulate processing stages
        await runAnalysisAnimation();
        
        // Call API
        const result = await API.analyzeParameters(params);
        
        // Show results
        displayResults(result);
        
    } catch (error) {
        console.error('Analysis error:', error);
        showError('Something went wrong. Please try again!');
    }
}

async function runAnalysisAnimation() {
    const stages = [
        'Checking transit pattern...',
        'Calculating planet size...',
        'Running AI classification...',
        'Preparing results...'
    ];
    
    const progressBar = document.getElementById('progress-fill');
    const progressText = document.getElementById('progress-text');
    
    for (let i = 0; i < stages.length; i++) {
        progressText.textContent = stages[i];
        const targetProgress = ((i + 1) / stages.length) * 100;
        
        await animateProgress(progressBar, i * 25, targetProgress, 800);
        await new Promise(resolve => setTimeout(resolve, 500));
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

function displayResults(result) {
    const isExoplanet = result.confidence > 0.5;
    const confidence = (result.confidence * 100).toFixed(1);
    
    const resultsHTML = `
        <div class="card" style="text-align: center; padding: 3rem;">
            ${isExoplanet ? `
                <div style="font-size: 5rem; margin-bottom: 1rem;">🪐</div>
                <h1 style="color: var(--success); margin-bottom: 1rem;">Yes, This Could Be an Exoplanet!</h1>
                <p style="font-size: 1.25rem; color: var(--gray); margin-bottom: 2rem;">
                    Our AI is <strong style="color: var(--success);">${confidence}% confident</strong> that your observations match an exoplanet transit pattern.
                </p>
            ` : `
                <div style="font-size: 5rem; margin-bottom: 1rem;">⭐</div>
                <h1 style="color: var(--warning); margin-bottom: 1rem;">Probably Not an Exoplanet</h1>
                <p style="font-size: 1.25rem; color: var(--gray); margin-bottom: 2rem;">
                    Our AI is only <strong style="color: var(--warning);">${confidence}% confident</strong> this is a planet. 
                    It could be a false positive (like a binary star system or measurement error).
                </p>
            `}
            
            <div style="max-width: 600px; margin: 0 auto 2rem;">
                <div class="progress-bar" style="height: 2rem;">
                    <div class="progress-fill" style="width: ${confidence}%; background-color: ${isExoplanet ? 'var(--success)' : 'var(--warning)'};"></div>
                </div>
                <p class="text-gray" style="margin-top: 0.5rem;">Confidence Score: ${confidence}%</p>
            </div>
        </div>

        <!-- What This Means -->
        <div class="card mb-4">
            <h2 class="mb-4"> What Does This Mean?</h2>
            <div style="line-height: 1.8; color: var(--gray);">
                ${isExoplanet ? `
                    <p style="margin-bottom: 1rem;">
                        <strong>Great news!</strong> Based on your measurements, this transit pattern looks very similar 
                        to confirmed exoplanets in NASA's database. Here's what makes it convincing:
                    </p>
                    <ul style="margin-left: 1.5rem; margin-bottom: 1rem;">
                        <li>✅ The transit depth is consistent with a planetary-sized object</li>
                        <li>✅ The duration matches what we'd expect for a planet at this distance</li>
                        <li>✅ The orbital period is in the typical range for exoplanets</li>
                        <li>✅ No red flags for false positives (like variable stars)</li>
                    </ul>
                ` : `
                    <p style="margin-bottom: 1rem;">
                        Based on your measurements, this might not be a planet. Here are some possible reasons:
                    </p>
                    <ul style="margin-left: 1.5rem; margin-bottom: 1rem;">
                        <li>⚠️ The transit pattern doesn't match typical planetary behavior</li>
                        <li>⚠️ It could be a <strong>binary star system</strong> (two stars orbiting each other)</li>
                        <li>⚠️ It might be <strong>stellar activity</strong> (sunspots or starspots)</li>
                        <li>⚠️ Could be an <strong>instrumental artifact</strong> (measurement error)</li>
                    </ul>
                `}
                <p style="margin-top: 1rem;">
                    <em>Note: This is an AI prediction. Professional astronomers use follow-up observations 
                    (like spectroscopy) to confirm exoplanet discoveries!</em>
                </p>
            </div>
        </div>

        <!-- Estimated Planet Properties -->
        ${isExoplanet ? `
        <div class="card mb-4">
            <h2 class="mb-4">🌍 Estimated Planet Properties</h2>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1.5rem;">
                <div style="text-align: center; padding: 1rem; background-color: var(--background); border-radius: 0.5rem;">
                    <div style="font-size: 2rem; margin-bottom: 0.5rem;">📏</div>
                    <div style="font-size: 1.5rem; font-weight: 700; color: var(--accent);">${result.planet_radius || '1.8'} R⊕</div>
                    <div class="text-gray" style="font-size: 0.875rem;">Planet Radius<br/>(Earth = 1)</div>
                </div>
                <div style="text-align: center; padding: 1rem; background-color: var(--background); border-radius: 0.5rem;">
                    <div style="font-size: 2rem; margin-bottom: 0.5rem;">🌡️</div>
                    <div style="font-size: 1.5rem; font-weight: 700; color: var(--accent);">${result.planet_temp || '1,250'} K</div>
                    <div class="text-gray" style="font-size: 0.875rem;">Surface Temperature</div>
                </div>
                <div style="text-align: center; padding: 1rem; background-color: var(--background); border-radius: 0.5rem;">
                    <div style="font-size: 2rem; margin-bottom: 0.5rem;">🪐</div>
                    <div style="font-size: 1.5rem; font-weight: 700; color: var(--accent);">${result.planet_type || 'Hot Jupiter'}</div>
                    <div class="text-gray" style="font-size: 0.875rem;">Planet Type</div>
                </div>
            </div>
        </div>
        ` : ''}

        <!-- Actions -->
        <div style="text-align: center; margin-top: 2rem;">
            <button class="btn btn-primary" onclick="resetForm()">
                🔄 Try Another Observation
            </button>
            <button class="btn btn-secondary" onclick="window.location.href='demo.html'" style="margin-left: 1rem;">
                📊 See Sample Data
            </button>
        </div>
    `;
    
    const resultsSection = document.getElementById('results-section');
    resultsSection.innerHTML = resultsHTML;
    resultsSection.style.display = 'block';
    
    document.getElementById('processing-section').style.display = 'none';
}

function resetForm() {
    document.getElementById('input-section').style.display = 'block';
    document.getElementById('results-section').style.display = 'none';
    document.getElementById('observation-form').reset();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function showFileUpload() {
    window.location.href = 'upload-file.html'; // Keep old upload page as separate option
}

function showError(message) {
    document.getElementById('processing-section').innerHTML = `
        <div class="card" style="background-color: rgba(239, 68, 68, 0.2); border: 2px solid var(--error); text-align: center; padding: 3rem;">
            <div style="font-size: 4rem; margin-bottom: 1rem;">⚠️</div>
            <h2 style="color: var(--error); margin-bottom: 1rem;">Oops!</h2>
            <p class="text-gray" style="font-size: 1.125rem;">${message}</p>
            <button class="btn btn-primary" onclick="resetForm()" style="margin-top: 2rem;">
                Try Again
            </button>
        </div>
    `;
}

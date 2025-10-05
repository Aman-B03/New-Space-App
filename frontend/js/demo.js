/**
 * Demo page functionality
 */

let currentTarget = null;
let allSamples = [];

document.addEventListener('DOMContentLoaded', async () => {
    await loadSamples();
    initializeTabs('analysis-tabs');
});

async function loadSamples() {
    try {
        showLoading('sidebar-samples');
        allSamples = await API.getSamples();
        
        renderSamplesList(allSamples);
        
        // Load first sample by default
        if (allSamples.length > 0) {
            await loadAnalysis(allSamples[0].id);
        }
    } catch (error) {
        console.error('Error loading samples:', error);
        showError('sidebar-samples', 'Failed to load samples');
    }
}

function renderSamplesList(samples) {
    const container = document.getElementById('sidebar-samples');
    if (!container) return;

    container.innerHTML = samples.map(sample => `
        <div class="sample-item" onclick="loadAnalysis('${sample.id}')" data-target="${sample.id}">
            <div style="font-weight: 600; margin-bottom: 0.25rem;">${sample.id}</div>
            <div style="font-size: 0.875rem; color: var(--gray);">${sample.name}</div>
            <div style="margin-top: 0.5rem;">
                <span class="confidence-badge ${getConfidenceClass(sample.confidence)}" 
                      style="display: inline-block; padding: 0.25rem 0.5rem; font-size: 0.75rem; border-radius: 0.25rem;">
                    ${formatConfidence(sample.confidence)}
                </span>
            </div>
        </div>
    `).join('');
}

async function loadAnalysis(targetId) {
    try {
        currentTarget = targetId;
        
        // Update active sample in sidebar
        document.querySelectorAll('.sample-item').forEach(item => {
            if (item.getAttribute('data-target') === targetId) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        });

        // Show loading state
        showLoading('main-content');

        // Fetch analysis data
        const data = await API.getAnalysis(targetId);

        // Render target header
        renderTargetHeader(data.target);

        // Render plots and data
        renderOverviewTab(data);
        renderAIInsightsTab(data);
        renderDataTab(data);

        // Show main content
        document.getElementById('main-content').style.display = 'block';
        
    } catch (error) {
        console.error('Error loading analysis:', error);
        showError('main-content', 'Failed to load analysis data');
    }
}

function renderTargetHeader(target) {
    const headerHtml = `
        <div class="card target-header">
            <div>
                <h1 style="margin-bottom: 0.25rem;">${target.id}</h1>
                <p class="text-gray">${target.name}</p>
            </div>
            <div class="confidence-badge ${getConfidenceClass(target.confidence)}">
                <div style="font-size: 0.875rem; font-weight: 600;">${target.classification}</div>
                <div style="font-size: 1.5rem; font-weight: 700;">${formatConfidence(target.confidence)}</div>
            </div>
        </div>
        
        <div class="card stellar-params">
            <div>
                <div class="text-gray" style="font-size: 0.875rem;">Teff (K)</div>
                <div style="font-size: 1.125rem; font-weight: 600;">${formatNumber(target.stellarParams.teff, 0)}</div>
            </div>
            <div>
                <div class="text-gray" style="font-size: 0.875rem;">Radius (R☉)</div>
                <div style="font-size: 1.125rem; font-weight: 600;">${formatNumber(target.stellarParams.radius)}</div>
            </div>
            <div>
                <div class="text-gray" style="font-size: 0.875rem;">Magnitude</div>
                <div style="font-size: 1.125rem; font-weight: 600;">${formatNumber(target.stellarParams.magnitude, 1)}</div>
            </div>
        </div>
    `;

    const headerContainer = document.getElementById('target-header');
    if (headerContainer) {
        headerContainer.innerHTML = headerHtml;
    }
}

function renderOverviewTab(data) {
    // Create plots
    setTimeout(() => {
        createLightCurvePlot('plot-lightcurve', data.lightCurve.time, data.lightCurve.flux, 'Raw Light Curve');
        createPhaseFoldedPlot('plot-phasefolded', data.phaseFolded.phase, data.phaseFolded.flux);
        createPeriodogramPlot('plot-periodogram', data.periodogram.frequency, data.periodogram.power);
    }, 100);
}

function renderAIInsightsTab(data) {
    const confidence = data.target.confidence;
    const features = data.features;

    const insightsHtml = `
        <div class="plot-grid">
            <div class="card" style="background-color: var(--background);">
                <h3 style="margin-bottom: 1rem;">Classification Confidence</h3>
                <div style="margin-bottom: 1rem;">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                        <span>Planet</span>
                        <span>${formatConfidence(confidence)}</span>
                    </div>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${confidence * 100}%;"></div>
                    </div>
                </div>
                <div>
                    <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                        <span>False Positive</span>
                        <span>${formatConfidence(1 - confidence)}</span>
                    </div>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${(1 - confidence) * 100}%; background-color: var(--error);"></div>
                    </div>
                </div>
            </div>
            
            <div class="card" style="background-color: var(--background);">
                <h3 style="margin-bottom: 1rem;">Feature Importance</h3>
                <div style="font-size: 0.875rem;">
                    ${Object.entries(features).slice(0, 6).map(([key, value]) => `
                        <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                            <span class="text-gray">${key.replace(/_/g, ' ')}</span>
                            <span style="font-family: monospace;">${formatNumber(value, 3)}</span>
                        </div>
                    `).join('')}
                </div>
            </div>
        </div>
        
        <div class="card" style="background-color: var(--background);">
            <h3 style="margin-bottom: 0.75rem;">Why this classification?</h3>
            <ul style="color: var(--gray); line-height: 1.8;">
                <li>Transit depth consistent with planetary radius</li>
                <li>No significant odd-even depth asymmetry detected</li>
                <li>Centroid offset within acceptable range</li>
                <li>High signal-to-noise ratio (SNR &gt; 10)</li>
            </ul>
        </div>
    `;

    const container = document.getElementById('tab-insights');
    if (container) {
        container.innerHTML = insightsHtml;
    }
}

function renderDataTab(data) {
    const dataHtml = `
        <div style="overflow-x: auto;">
            <table style="width: 100%; font-size: 0.875rem;">
                <thead style="border-bottom: 2px solid #374151;">
                    <tr>
                        <th style="text-align: left; padding: 0.75rem;">Parameter</th>
                        <th style="text-align: left; padding: 0.75rem;">Value</th>
                        <th style="text-align: left; padding: 0.75rem;">Unit</th>
                    </tr>
                </thead>
                <tbody style="color: var(--gray);">
                    <tr style="border-bottom: 1px solid #374151;">
                        <td style="padding: 0.5rem;">Period</td>
                        <td style="padding: 0.5rem;">3.52</td>
                        <td style="padding: 0.5rem;">days</td>
                    </tr>
                    <tr style="border-bottom: 1px solid #374151;">
                        <td style="padding: 0.5rem;">Duration</td>
                        <td style="padding: 0.5rem;">3.2</td>
                        <td style="padding: 0.5rem;">hours</td>
                    </tr>
                    <tr style="border-bottom: 1px solid #374151;">
                        <td style="padding: 0.5rem;">Depth</td>
                        <td style="padding: 0.5rem;">1450</td>
                        <td style="padding: 0.5rem;">ppm</td>
                    </tr>
                    <tr style="border-bottom: 1px solid #374151;">
                        <td style="padding: 0.5rem;">Impact Parameter</td>
                        <td style="padding: 0.5rem;">0.42</td>
                        <td style="padding: 0.5rem;">-</td>
                    </tr>
                    <tr style="border-bottom: 1px solid #374151;">
                        <td style="padding: 0.5rem;">Planet Radius</td>
                        <td style="padding: 0.5rem;">1.8</td>
                        <td style="padding: 0.5rem;">R⊕</td>
                    </tr>
                    <tr style="border-bottom: 1px solid #374151;">
                        <td style="padding: 0.5rem;">Equilibrium Temp</td>
                        <td style="padding: 0.5rem;">1250</td>
                        <td style="padding: 0.5rem;">K</td>
                    </tr>
                </tbody>
            </table>
        </div>
        
        <div style="margin-top: 1rem;">
            <button class="btn btn-secondary" onclick="downloadData()">
                <span>Download CSV</span>
            </button>
        </div>
    `;

    const container = document.getElementById('tab-data');
    if (container) {
        container.innerHTML = dataHtml;
    }
}

function downloadData() {
    alert('Download feature coming soon!');
}

function shareLink() {
    const url = `${window.location.origin}/demo.html?target=${currentTarget}`;
    navigator.clipboard.writeText(url);
    alert('Link copied to clipboard!');
}

function flagForReview() {
    alert('Thank you! This target has been flagged for expert review.');
}

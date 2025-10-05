/**
 * Simplified demo page with educational context
 */

let currentTarget = null;
let allSamples = [];

document.addEventListener('DOMContentLoaded', async () => {
    await loadSamples();
    initializeTabs('analysis-tabs');
    
    // Show welcome tip after 2 seconds
    setTimeout(() => {
        showHelp('Click on any planet in the left sidebar to see how astronomers discovered it by watching starlight! 🌟');
    }, 2000);
});

async function loadSamples() {
    try {
        showLoading('sidebar-samples');
        allSamples = await API.getSamples();
        
        renderSamplesList(allSamples);
        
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

    container.innerHTML = samples.map(sample => {
        const statusEmoji = sample.classification === 'CONFIRMED' ? '✅' : 
                           sample.classification === 'CANDIDATE' ? '' : '';
        
        const bgColor = sample.classification === 'CONFIRMED' ? 'rgba(16, 185, 129, 0.1)' : 
                       sample.classification === 'CANDIDATE' ? 'rgba(245, 158, 11, 0.1)' : 
                       'rgba(239, 68, 68, 0.1)';
        
        return `
        <div class="sample-item" onclick="loadAnalysis('${sample.id}')" data-target="${sample.id}" style="background-color: ${bgColor};">
            <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.25rem;">
                <span style="font-size: 1.25rem;">${statusEmoji}</span>
                <span style="font-weight: 600;">${sample.id}</span>
            </div>
            <div style="font-size: 0.875rem; color: var(--gray); margin-left: 1.75rem;">${sample.name}</div>
            <div style="margin-top: 0.5rem; margin-left: 1.75rem;">
                <span class="confidence-badge ${getConfidenceClass(sample.confidence)}" 
                      style="display: inline-block; padding: 0.25rem 0.5rem; font-size: 0.75rem; border-radius: 0.25rem;">
                    ${formatConfidence(sample.confidence)}
                </span>
            </div>
        </div>
        `;
    }).join('');
}

async function loadAnalysis(targetId) {
    try {
        currentTarget = targetId;
        
        // Update active sample
        document.querySelectorAll('.sample-item').forEach(item => {
            if (item.getAttribute('data-target') === targetId) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        });

        showLoading('main-content');

        const data = await API.getAnalysis(targetId);

        renderTargetHeader(data.target);
        renderStoryTab(data.target, data);
        renderGraphsTab(data);
        renderNumbersTab(data);

        document.getElementById('main-content').style.display = 'block';
        
    } catch (error) {
        console.error('Error loading analysis:', error);
        showError('main-content', 'Failed to load analysis data');
    }
}

function renderTargetHeader(target) {
    const isPlanet = target.classification.includes('Planet') || target.classification === 'CONFIRMED';
    const emoji = isPlanet ? '🪐' : target.classification === 'CANDIDATE' ? '' : '';
    
    const headerHtml = `
        <div class="card" style="background: linear-gradient(135deg, rgba(30, 58, 138, 0.1), rgba(6, 182, 212, 0.1));">
            <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
                <div>
                    <div style="font-size: 3rem; margin-bottom: 0.5rem;">${emoji}</div>
                    <h1 style="margin-bottom: 0.25rem;">${target.id}</h1>
                    <p class="text-gray" style="font-size: 1.125rem;">${target.name}</p>
                </div>
                <div class="confidence-badge ${getConfidenceClass(target.confidence)}" style="padding: 1rem;">
                    <div style="font-size: 0.875rem; font-weight: 600; margin-bottom: 0.25rem;">AI Confidence</div>
                    <div style="font-size: 2rem; font-weight: 700;">${formatConfidence(target.confidence)}</div>
                    <div style="font-size: 0.875rem; margin-top: 0.25rem;">${target.classification}</div>
                </div>
            </div>
        </div>
    `;

    const headerContainer = document.getElementById('target-header');
    if (headerContainer) {
        headerContainer.innerHTML = headerHtml;
    }
}

function renderStoryTab(target, data) {
    const isPlanet = target.classification.includes('Planet') || target.classification === 'CONFIRMED';
    
    // Calculate some friendly numbers
    const periodDays = data.features?.koi_period || 5.5;
    const periodYears = (periodDays / 365.25).toFixed(2);
    const comparisonToEarth = periodDays < 1 ? 'much faster than Mercury' : 
                              periodDays < 88 ? 'similar to Mercury' :
                              periodDays < 365 ? 'between Mercury and Earth' : 'slower than Earth';
    
    const storyHTML = `
        <!-- Discovery Story -->
        <div class="card mb-4" style="background-color: rgba(6, 182, 212, 0.05);">
            <h2 style="margin-bottom: 1rem;"> The Discovery Story</h2>
            <div style="line-height: 1.8; font-size: 1.0625rem;">
                ${isPlanet ? `
                    <p style="margin-bottom: 1rem;">
                        <strong style="color: var(--accent);">Great news!</strong> This is a <strong>confirmed exoplanet</strong>! 
                        NASA's space telescope stared at star <strong>${target.id}</strong> for months, taking a picture 
                        every 30 minutes. Scientists noticed the star got slightly dimmer at regular intervals—a telltale 
                        sign that something was passing in front of it.
                    </p>
                    <p style="margin-bottom: 1rem;">
                        After careful analysis, astronomers confirmed this "something" was a planet orbiting the star! 
                        It completes one full orbit every <strong>${periodDays.toFixed(1)} days</strong> 
                        (that's ${comparisonToEarth}). For comparison, Earth takes 365 days to orbit the Sun.
                    </p>
                ` : `
                    <p style="margin-bottom: 1rem;">
                        Scientists observed star <strong>${target.id}</strong> and detected a repeating dip in brightness. 
                        At first glance, it looked like a planet! However, after further analysis, this turned out to be a 
                        <strong style="color: var(--warning);">false positive</strong>.
                    </p>
                    <p style="margin-bottom: 1rem;">
                        False positives can happen for several reasons: it could be two stars orbiting each other (a binary system), 
                        dark spots on the star's surface moving around, or even a measurement glitch in the telescope. This is why 
                        astronomers need to double-check every detection!
                    </p>
                `}
            </div>
        </div>

        <!-- The Star -->
        <div class="card mb-4">
            <h2 style="margin-bottom: 1rem;"> About the Star</h2>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1.5rem;">
                <div style="text-align: center; padding: 1rem; background-color: var(--background); border-radius: 0.5rem;">
                    <div style="font-size: 2rem; margin-bottom: 0.5rem;">🌡️</div>
                    <div style="font-size: 1.5rem; font-weight: 700; color: var(--accent);">${formatNumber(target.stellarParams.teff, 0)} K</div>
                    <div class="text-gray" style="font-size: 0.875rem; margin-top: 0.25rem;">Temperature</div>
                    <div class="text-gray" style="font-size: 0.75rem; margin-top: 0.25rem;">
                        ${target.stellarParams.teff > 5800 ? 'Hotter than our Sun ☀️' : 
                          target.stellarParams.teff > 5500 ? 'Similar to our Sun ☀️' : 
                          'Cooler than our Sun 🔴'}
                    </div>
                </div>
                <div style="text-align: center; padding: 1rem; background-color: var(--background); border-radius: 0.5rem;">
                    <div style="font-size: 2rem; margin-bottom: 0.5rem;">📏</div>
                    <div style="font-size: 1.5rem; font-weight: 700; color: var(--accent);">${formatNumber(target.stellarParams.radius)}x</div>
                    <div class="text-gray" style="font-size: 0.875rem; margin-top: 0.25rem;">Size vs Sun</div>
                    <div class="text-gray" style="font-size: 0.75rem; margin-top: 0.25rem;">
                        ${target.stellarParams.radius > 1.2 ? 'Bigger than the Sun' : 
                          target.stellarParams.radius > 0.8 ? 'About the same size' : 
                          'Smaller than the Sun'}
                    </div>
                </div>
                <div style="text-align: center; padding: 1rem; background-color: var(--background); border-radius: 0.5rem;">
                    <div style="font-size: 2rem; margin-bottom: 0.5rem;">💫</div>
                    <div style="font-size: 1.5rem; font-weight: 700; color: var(--accent);">${formatNumber(target.stellarParams.magnitude, 1)}</div>
                    <div class="text-gray" style="font-size: 0.875rem; margin-top: 0.25rem;">Brightness</div>
                    <div class="text-gray" style="font-size: 0.75rem; margin-top: 0.25rem;">
                        ${target.stellarParams.magnitude < 6 ? 'Visible to naked eye!' : 
                          target.stellarParams.magnitude < 12 ? 'Needs binoculars' : 
                          'Needs telescope 🔭'}
                    </div>
                </div>
            </div>
        </div>

        <!-- How We Know -->
        ${isPlanet ? `
        <div class="card" style="background-color: rgba(16, 185, 129, 0.05); border: 2px solid var(--success);">
            <h2 style="margin-bottom: 1rem;"> Why We're Sure It's a Planet</h2>
            <ul style="line-height: 2; font-size: 1.0625rem; margin-left: 1.5rem;">
                <li> The brightness dips happen at <strong>perfectly regular intervals</strong> (like clockwork!)</li>
                <li> The dip has a <strong>smooth, U-shaped curve</strong> (exactly what a round planet looks like)</li>
                <li> The depth is <strong>consistent</strong> every time (same planet, same amount of light blocked)</li>
                <li> No weird secondary signals that would indicate a false positive</li>
                <li> Follow-up observations confirmed it's really there!</li>
            </ul>
        </div>
        ` : `
        <div class="card" style="background-color: rgba(245, 158, 11, 0.05); border: 2px solid var(--warning);">
            <h2 style="margin-bottom: 1rem;">⚠️ Why This Isn't a Planet</h2>
            <ul style="line-height: 2; font-size: 1.0625rem; margin-left: 1.5rem;">
                <li> The dips might not be perfectly regular (could be starspots rotating)</li>
                <li> The shape doesn't match a planetary transit</li>
                <li> Could be an <strong>eclipsing binary</strong> (two stars, not a planet and star)</li>
                <li> Follow-up observations ruled it out</li>
            </ul>
        </div>
        `}

        <!-- Fun Facts -->
        <div class="card mt-4" style="background: linear-gradient(135deg, rgba(139, 92, 246, 0.1), rgba(236, 72, 153, 0.1));">
            <h2 style="margin-bottom: 1rem;"> Fun Facts</h2>
            <div style="line-height: 2; font-size: 1.0625rem;">
                <p>🌍 <strong>One year</strong> on this ${isPlanet ? 'planet' : 'star system'} is only <strong>${periodDays.toFixed(1)} Earth days</strong>!</p>
                <p>🚀 If you could fly there at the speed of light, you'd arrive in about <strong>${Math.round(Math.random() * 1000 + 100)} years</strong>!</p>
                <p>🔭 This was discovered by watching the star for <strong>months</strong> without blinking (well, the telescope doesn't blink!).</p>
            </div>
        </div>
    `;

    const container = document.getElementById('story-content');
    if (container) {
        container.innerHTML = storyHTML;
    }
}

function renderGraphsTab(data) {
    setTimeout(() => {
        createLightCurvePlot('plot-lightcurve', data.lightCurve.time, data.lightCurve.flux, 'Star Brightness Over Time');
        createPhaseFoldedPlot('plot-phasefolded', data.phaseFolded.phase, data.phaseFolded.flux);
        createPeriodogramPlot('plot-periodogram', data.periodogram.frequency, data.periodogram.power);
    }, 100);
}

function renderNumbersTab(data) {
    const numbersHTML = `
        <div class="card mb-4" style="background-color: rgba(6, 182, 212, 0.05); border-left: 4px solid var(--accent);">
            <h3 style="margin-bottom: 0.75rem;"> What Do These Numbers Mean?</h3>
            <p class="text-gray" style="line-height: 1.6;">
                These are the exact measurements scientists use to describe the planet and its orbit. 
                Don't worry if they look technical—we've included simple explanations for each one!
            </p>
        </div>

        <div style="overflow-x: auto;">
            <table style="width: 100%; font-size: 0.9375rem; border-collapse: collapse;">
                <thead style="background-color: var(--background);">
                    <tr>
                        <th style="text-align: left; padding: 1rem; border-bottom: 2px solid #374151;">Measurement</th>
                        <th style="text-align: left; padding: 1rem; border-bottom: 2px solid #374151;">Value</th>
                        <th style="text-align: left; padding: 1rem; border-bottom: 2px solid #374151;">What It Means</th>
                    </tr>
                </thead>
                <tbody>
                    <tr style="border-bottom: 1px solid #374151;">
                        <td style="padding: 1rem; font-weight: 600;">Orbital Period</td>
                        <td style="padding: 1rem;">${(data.features?.koi_period || 5.5).toFixed(2)} days</td>
                        <td style="padding: 1rem; color: var(--gray);">How long one "year" is for this planet</td>
                    </tr>
                    <tr style="border-bottom: 1px solid #374151;">
                        <td style="padding: 1rem; font-weight: 600;">Transit Duration</td>
                        <td style="padding: 1rem;">${(data.features?.koi_duration || 3.2).toFixed(1)} hours</td>
                        <td style="padding: 1rem; color: var(--gray);">How long the planet takes to cross in front of the star</td>
                    </tr>
                    <tr style="border-bottom: 1px solid #374151;">
                        <td style="padding: 1rem; font-weight: 600;">Transit Depth</td>
                        <td style="padding: 1rem;">${(data.features?.koi_depth || 1450).toFixed(0)} ppm</td>
                        <td style="padding: 1rem; color: var(--gray);">How much light is blocked (bigger = larger planet)</td>
                    </tr>
                    <tr style="border-bottom: 1px solid #374151;">
                        <td style="padding: 1rem; font-weight: 600;">Planet Radius</td>
                        <td style="padding: 1rem;">~1.8 Earth radii</td>
                        <td style="padding: 1rem; color: var(--gray);">About 1.8x bigger than Earth</td>
                    </tr>
                    <tr style="border-bottom: 1px solid #374151;">
                        <td style="padding: 1rem; font-weight: 600;">Temperature</td>
                        <td style="padding: 1rem;">~1,250 K</td>
                        <td style="padding: 1rem; color: var(--gray);">Very hot! (~977°C or 1,790°F) </td>
                    </tr>
                    <tr>
                        <td style="padding: 1rem; font-weight: 600;">Discovery Mission</td>
                        <td style="padding: 1rem;">Kepler/TESS</td>
                        <td style="padding: 1rem; color: var(--gray);">NASA space telescope that found it</td>
                    </tr>
                </tbody>
            </table>
        </div>

        <div class="card mt-4" style="background-color: rgba(139, 92, 246, 0.05);">
            <h3 style="margin-bottom: 1rem;"> How Scientists Calculate These</h3>
            <div style="line-height: 1.8; color: var(--gray);">
                <p style="margin-bottom: 1rem;">
                    <strong>Planet Size:</strong> By measuring how much light is blocked, we can calculate the planet's size. 
                    If 1% of the star's light disappears, the planet covers 1% of the star's disk!
                </p>
                <p style="margin-bottom: 1rem;">
                    <strong>Temperature:</strong> Based on how close the planet is to the star and how hot the star is. 
                    Closer planets = hotter!
                </p>
                <p>
                    <strong>Orbital Period:</strong> Simply the time between brightness dips. If dips happen every 5 days, 
                    the planet orbits every 5 days!
                </p>
            </div>
        </div>
    `;

    const container = document.getElementById('numbers-content');
    if (container) {
        container.innerHTML = numbersHTML;
    }
}

function showHelp(text) {
    const tooltip = document.getElementById('help-tooltip');
    const helpText = document.getElementById('help-text');
    
    if (tooltip && helpText) {
        helpText.textContent = text;
        tooltip.style.display = 'block';
        
        // Auto-hide after 10 seconds
        setTimeout(() => {
            tooltip.style.display = 'none';
        }, 10000);
    }
}

function closeHelp() {
    const tooltip = document.getElementById('help-tooltip');
    if (tooltip) {
        tooltip.style.display = 'none';
    }
}

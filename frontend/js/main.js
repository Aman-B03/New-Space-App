/**
 * Shared utilities and API client
 */

const API_BASE_URL = 'http://localhost:5000/api';

// API Client
const API = {
    async getSamples() {
        const response = await fetch(`${API_BASE_URL}/samples`);
        if (!response.ok) throw new Error('Failed to fetch samples');
        return response.json();
    },
    async analyzeParameters(params) {
        const response = await fetch(`${API_BASE_URL}/analyze-parameters`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(params)
        });

        if (!response.ok) throw new Error('Analysis failed');
        return response.json();
    },

    async getAnalysis(targetId) {
        const response = await fetch(`${API_BASE_URL}/analysis/${targetId}`);
        if (!response.ok) throw new Error('Failed to fetch analysis');
        return response.json();
    },

    async uploadFile(file, options = {}) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('options', JSON.stringify(options));

        const response = await fetch(`${API_BASE_URL}/upload`, {
            method: 'POST',
            body: formData
        });

        if (!response.ok) throw new Error('Upload failed');
        return response.json();
    },

    async getModelInfo() {
        const response = await fetch(`${API_BASE_URL}/model/info`);
        if (!response.ok) throw new Error('Failed to fetch model info');
        return response.json();
    }
};

// Utility Functions
function formatNumber(num, decimals = 2) {
    if (num === null || num === undefined) return 'N/A';
    return parseFloat(num).toFixed(decimals);
}

function formatConfidence(confidence) {
    return `${(confidence * 100).toFixed(1)}%`;
}

function getConfidenceClass(confidence) {
    if (confidence >= 0.9) return 'high';
    if (confidence >= 0.7) return 'medium';
    return 'low';
}

function showLoading(elementId) {
    const element = document.getElementById(elementId);
    if (element) {
        element.innerHTML = '<div class="spinner"></div>';
    }
}

function showError(elementId, message) {
    const element = document.getElementById(elementId);
    if (element) {
        element.innerHTML = `
            <div class="card" style="background-color: rgba(239, 68, 68, 0.2); border: 2px solid var(--error);">
                <p style="color: var(--error);">${message}</p>
            </div>
        `;
    }
}

// Plot utilities using Plotly
function createLightCurvePlot(containerId, time, flux, title = 'Light Curve') {
    const trace = {
        x: time,
        y: flux,
        type: 'scatter',
        mode: 'lines',
        line: { color: '#06B6D4', width: 1 },
        name: 'Flux'
    };

    const layout = {
        title: { text: title, font: { color: '#F1F5F9', size: 16 } },
        paper_bgcolor: '#1E293B',
        plot_bgcolor: '#0F172A',
        xaxis: {
            title: 'Time (days)',
            color: '#94A3B8',
            gridcolor: '#334155'
        },
        yaxis: {
            title: 'Normalized Flux',
            color: '#94A3B8',
            gridcolor: '#334155'
        },
        margin: { t: 50, r: 20, b: 50, l: 60 },
        hovermode: 'closest',
        autosize: true
    };

    const config = {
        responsive: true,
        displayModeBar: true,
        displaylogo: false
    };

    Plotly.newPlot(containerId, [trace], layout, config);
}

function createPhaseFoldedPlot(containerId, phase, flux) {
    const trace = {
        x: phase,
        y: flux,
        type: 'scatter',
        mode: 'markers',
        marker: {
            color: '#06B6D4',
            size: 4,
            opacity: 0.6
        },
        name: 'Data'
    };

    const layout = {
        title: { text: 'Phase-Folded Transit', font: { color: '#F1F5F9', size: 16 } },
        paper_bgcolor: '#1E293B',
        plot_bgcolor: '#0F172A',
        xaxis: {
            title: 'Phase',
            color: '#94A3B8',
            gridcolor: '#334155'
        },
        yaxis: {
            title: 'Normalized Flux',
            color: '#94A3B8',
            gridcolor: '#334155'
        },
        margin: { t: 50, r: 20, b: 50, l: 60 },
        autosize: true
    };

    const config = {
        responsive: true,
        displayModeBar: true,
        displaylogo: false
    };

    Plotly.newPlot(containerId, [trace], layout, config);
}

function createPeriodogramPlot(containerId, frequency, power) {
    const trace = {
        x: frequency,
        y: power,
        type: 'scatter',
        mode: 'lines',
        line: { color: '#10B981', width: 2 },
        fill: 'tozeroy',
        fillcolor: 'rgba(16, 185, 129, 0.2)',
        name: 'Power'
    };

    const layout = {
        title: { text: 'Periodogram', font: { color: '#F1F5F9', size: 16 } },
        paper_bgcolor: '#1E293B',
        plot_bgcolor: '#0F172A',
        xaxis: {
            title: 'Frequency (1/days)',
            color: '#94A3B8',
            gridcolor: '#334155'
        },
        yaxis: {
            title: 'Power',
            color: '#94A3B8',
            gridcolor: '#334155'
        },
        margin: { t: 50, r: 20, b: 50, l: 60 },
        autosize: true
    };

    const config = {
        responsive: true,
        displayModeBar: true,
        displaylogo: false
    };

    Plotly.newPlot(containerId, [trace], layout, config);
}

// Tab functionality
function initializeTabs(tabContainerId) {
    const container = document.getElementById(tabContainerId);
    if (!container) return;

    const tabs = container.querySelectorAll('.tab');
    const contents = container.querySelectorAll('.tab-content');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            // Remove active class from all tabs and contents
            tabs.forEach(t => t.classList.remove('active'));
            contents.forEach(c => c.classList.remove('active'));

            // Add active class to clicked tab and corresponding content
            tab.classList.add('active');
            const targetId = tab.getAttribute('data-tab');
            const targetContent = document.getElementById(targetId);
            if (targetContent) {
                targetContent.classList.add('active');
            }
        });
    });
}

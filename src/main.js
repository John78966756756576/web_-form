import './style.css';

// DOM elements
const landingScreen = document.getElementById('landing-screen');
const uploadScreen = document.getElementById('upload-screen');
const newRequestBtn = document.getElementById('new-request-btn');
const uploadArea = document.getElementById('upload-area');
const fileInput = document.getElementById('file-input');
const chooseFileBtn = document.getElementById('choose-file-btn');
const submitBtn = document.getElementById('submit-btn');
const loading = document.getElementById('loading');
const statusMessage = document.getElementById('status-message');

// Status elements
const workflowStatus = document.getElementById('workflow-status');
const uploadStatus = document.getElementById('upload-status');
const submitStatus = document.getElementById('submit-status');
const completeStatus = document.getElementById('complete-status');

let selectedFile = null;
let resumeUrl = null;
let currentWorkflowId = null;

// N8N Webhook Configuration
const N8N_WEBHOOK_URL = 'https://john57845738478.app.n8n.cloud/webhook-test/87476124-4418-43c2-933d-24347b484016';

// Add webhook status logging
console.log('🔗 N8N Webhook URL configured:', N8N_WEBHOOK_URL);

// New Request button handling
newRequestBtn.addEventListener('click', async () => {
    // Update status immediately
    updateStatus('workflow', 'in-progress');
    
    try {
        // Import workflow function
        const { startWorkflow } = await import('./workflow.js');
        
        // Create a dummy file for the initial workflow trigger
        const dummyFile = new File([''], 'workflow-start.txt', { type: 'text/plain' });
        
        const fileInfo = {
            file: dummyFile,
            fileName: 'workflow-start.txt',
            fileSize: 0,
            fileType: 'text/plain'
        };
        
        const additionalData = {
            action: 'new_request_started',
            step: 'workflow_initiated'
        };
        
        // Actually call the N8N webhook
        const result = await startWorkflow(fileInfo, additionalData);
        
        currentWorkflowId = result.workflowId || `claims_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        console.log('✅ Workflow started successfully:', {
            workflowId: currentWorkflowId,
            timestamp: new Date().toISOString(),
            response: result
        });
        
        // Update status to complete for workflow started
        updateStatus('workflow', 'complete');
        
    } catch (error) {
        console.error('❌ Error starting workflow:', error);
        updateStatus('workflow', 'error');
        showStatus('Failed to start workflow. Please try again.', 'error');
        return;
    }
    
    // Show upload screen after successful webhook trigger
    landingScreen.style.display = 'none';
    uploadScreen.style.display = 'block';
});

// Helper function to generate unique session ID
function generateSessionId() {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// File upload handling
uploadArea.addEventListener('click', () => {
    fileInput.click();
});

chooseFileBtn.addEventListener('click', () => {
    fileInput.click();
});

uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('dragover');
});

uploadArea.addEventListener('dragleave', () => {
    uploadArea.classList.remove('dragover');
});

uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
    const files = e.dataTransfer.files;
    if (files.length > 0) {
        handleFileSelect(files[0]);
    }
});

fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
        handleFileSelect(e.target.files[0]);
    }
});

function handleFileSelect(file) {
    selectedFile = file;
    document.querySelector('.upload-text').textContent = file.name;
    document.querySelector('.upload-subtext').textContent = `${(file.size / 1024 / 1024).toFixed(2)} MB`;
    submitBtn.disabled = false;
    
    // Update upload status
    updateStatus('upload', 'active');
}

// Submit button handling
submitBtn.addEventListener('click', async () => {
    if (!selectedFile) {
        showStatus('Please select a file first', 'error');
        return;
    }

    showLoading(true);
    updateStatus('submit', 'in-progress');
    
    try {
        // Import workflow function
        const { startWorkflow } = await import('./workflow.js');
        
        const fileInfo = {
            file: selectedFile,
            fileName: selectedFile.name,
            fileSize: selectedFile.size,
            fileType: selectedFile.type
        };
        
        const additionalData = {
            action: 'file_submission',
            step: 'file_uploaded',
            workflowId: currentWorkflowId,
            resumeToken: currentWorkflowId
        };
        
        // Actually call the N8N webhook with the file
        const result = await startWorkflow(fileInfo, additionalData);
        
        console.log('✅ Wait node webhook triggered successfully:', {
            workflowId: currentWorkflowId,
            timestamp: new Date().toISOString(),
            webhookUrl: N8N_WEBHOOK_URL,
            response: result
        });
        
        // Update status to complete
        updateStatus('submit', 'complete');
        updateStatus('complete', 'complete');
        
        showLoading(false);
        showStatus('File submitted successfully! Processing in progress...', 'success');
        
    } catch (error) {
        console.error('❌ Error submitting file:', error);
        
        showStatus('Failed to process request. Please try again.', 'error');
        updateStatus('submit', 'error');
        showLoading(false);
    }
});

function updateStatus(stage, status) {
    const statusMap = {
        'workflow': workflowStatus,
        'upload': uploadStatus,
        'submit': submitStatus,
        'complete': completeStatus
    };
    
    const element = statusMap[stage];
    if (element) {
        // Remove all status classes
        element.classList.remove('pending', 'active', 'in-progress', 'complete', 'error');
        // Add new status class
        element.classList.add(status);
    }
}

function showLoading(show) {
    loading.style.display = show ? 'block' : 'none';
    submitBtn.disabled = show || !selectedFile;
}

function showStatus(message, type) {
    statusMessage.textContent = message;
    statusMessage.className = `status-message status-${type}`;
    statusMessage.style.display = 'block';
    
    if (type === 'success') {
        setTimeout(() => {
            statusMessage.style.display = 'none';
        }, 5000);
    }
}
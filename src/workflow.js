// Workflow management functions

export async function startWorkflow(fileInfo, additionalData = {}) {
    const N8N_WEBHOOK_URL = '/api/webhook';
    
    // Check if this is a workflow start or file submission
    const isFileSubmission = additionalData.action === 'file_submission';
    
    let requestBody;
    let headers = {
        'X-Workflow-Source': 'ai-claims-portal',
        'Content-Type': 'application/json'
    };
    
    if (isFileSubmission) {
        // Convert file to base64 for N8N webhook
        const fileBase64 = await fileToBase64(fileInfo.file);
        
        const payload = {
            action: 'file_uploaded',
            workflowId: additionalData.workflowId,
            resumeToken: additionalData.resumeToken,
            fileName: fileInfo.fileName,
            fileSize: fileInfo.fileSize,
            fileType: fileInfo.fileType,
            timestamp: new Date().toISOString(),
            step: 'file_processing',
            fileData: fileBase64,
            binaryData: {
                data: fileBase64,
                mimeType: fileInfo.fileType,
                fileName: fileInfo.fileName
            }
        };
        
        requestBody = JSON.stringify(payload);
        headers['X-Request-ID'] = additionalData.workflowId;
        headers['X-Resume-Token'] = additionalData.resumeToken;
    } else {
        // For workflow start, send JSON data
        const payload = {
            action: 'start_workflow',
            workflowId: `claims_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            timestamp: new Date().toISOString(),
            source: 'web_portal',
            step: 'workflow_initiated'
        };
        
        requestBody = JSON.stringify(payload);
        headers['X-Request-ID'] = payload.workflowId;
    }
    
    try {
        const response = await fetch(N8N_WEBHOOK_URL, {
            method: 'POST',
            mode: 'cors',
            headers: headers,
            body: requestBody
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        let result;
        try {
            result = await response.json();
        } catch (jsonError) {
            console.warn('⚠️ Webhook response was not valid JSON, assuming success:', jsonError);
            result = { success: true, message: 'Webhook triggered, no JSON response received.' };
        }
        
        // Log successful webhook trigger
        console.log('✅ N8N Webhook triggered successfully:', {
            action: isFileSubmission ? 'file_submission' : 'workflow_start',
            timestamp: new Date().toISOString(),
            webhookUrl: N8N_WEBHOOK_URL,
            response: result
        });
        
        return result;
        
    } catch (error) {
        console.error('❌ Error triggering n8n webhook:', error);
        throw error;
    }
}

// Helper function to convert file to base64
function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result.split(',')[1]); // Remove data:mime;base64, prefix
        reader.onerror = error => reject(error);
    });
}

// Helper function to generate unique session ID
function generateSessionId() {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}
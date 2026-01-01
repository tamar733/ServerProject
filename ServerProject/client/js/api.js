class ApiService {
    constructor() {
        this.baseURL = 'http://127.0.0.1:3000';
    }

    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        const config = {
            headers: {
                'Content-Type': 'application/json',
                ...authService.getAuthHeaders(),
                ...options.headers
            },
            ...options
        };

        console.log('API request:', { url, config });

        try {
            const response = await fetch(url, config);
            console.log('API response status:', response.status);
            
            const data = await response.json();
            console.log('API response data:', data);

            if (!response.ok) {
                console.error('Server error details:', data);
                throw new Error(data.error || data.message || 'שגיאה בשרת');
            }

            return data;
        } catch (error) {
            console.error('API request error:', error);
            throw error;
        }
    }

    // Auth API
    async register(userData) {
        return this.request('/auth/register', {
            method: 'POST',
            body: JSON.stringify(userData)
        });
    }

    async login(credentials) {
        return this.request('/auth/login', {
            method: 'POST',
            body: JSON.stringify(credentials)
        });
    }

    // Teacher API - Assignments
    async createAssignment(assignmentData) {
        return this.request('/teacher/assignments', {
            method: 'POST',
            body: JSON.stringify(assignmentData)
        });
    }

    async getAllSubmissions() {
        return this.request('/teacher/submissions');
    }

    async gradeSubmission(studentId, assignmentId, gradeData) {
        return this.request(`/teacher/submissions/${studentId}/${assignmentId}`, {
            method: 'PUT',
            body: JSON.stringify(gradeData)
        });
    }

    async getAverageGrades() {
        return this.request('/teacher/stats/averages');
    }

    // Student API - Assignments
    async getOpenAssignments() {
        return this.request('/student/assignments');
    }

    async submitAssignment(submissionData) {
        console.log('API submitAssignment called with:', submissionData);
        try {
            const result = await this.request('/student/submissions', {
                method: 'POST',
                body: JSON.stringify(submissionData)
            });
            console.log('API submitAssignment result:', result);
            return result;
        } catch (error) {
            console.error('API submitAssignment error:', error);
            throw error;
        }
    }

    async getMySubmissions() {
        return this.request('/student/submissions/me');
    }
}

const apiService = new ApiService();
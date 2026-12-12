const configuredApiUrl = (process.env.REACT_APP_API_URL || '').trim().replace(/\/+$/, '');
const API_BASE_URL = configuredApiUrl
    || (process.env.NODE_ENV === 'test' ? 'http://localhost:5000' : '');

export default API_BASE_URL;

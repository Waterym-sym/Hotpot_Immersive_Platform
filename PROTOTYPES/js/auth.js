/**
 * 成都火锅文化数字展示与体验平台 - 前端认证与 API 封装
 */

const API_BASE_URL = 'http://localhost:8080/api/v1';

const auth = {
    // 存储 Token 和用户信息
    saveAuth(data) {
        localStorage.setItem('hotpot_token', data.token);
        localStorage.setItem('hotpot_user', JSON.stringify({
            username: data.username,
            nickname: data.nickname
        }));
    },

    // 清除登录状态
    logout() {
        localStorage.removeItem('hotpot_token');
        localStorage.removeItem('hotpot_user');
        window.location.href = 'index.html';
    },

    // 获取 Token
    getToken() {
        return localStorage.getItem('hotpot_token');
    },

    // 获取用户信息
    getUser() {
        const user = localStorage.getItem('hotpot_user');
        return user ? JSON.parse(user) : null;
    },

    // 检查是否登录
    isLoggedIn() {
        return !!this.getToken();
    },

    // 统一请求封装
    async request(endpoint, options = {}) {
        const token = this.getToken();
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers
        };

        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            ...options,
            headers
        });

        const ct = response.headers.get('content-type') || '';
        const raw = await response.text();
        let result = null;
        if (raw && ct.includes('application/json')) {
            try {
                result = JSON.parse(raw);
            } catch (e) {
                throw new Error('服务器返回了无效的 JSON');
            }
        }

        if (response.status === 401) {
            this.logout();
            throw new Error('认证过期，请重新登录');
        }

        if (response.status === 403) {
            throw new Error(result?.message || '没有权限访问该接口（请检查是否已登录或接口是否放行）');
        }

        if (!result) {
            throw new Error(raw || `请求失败（HTTP ${response.status}）`);
        }

        if (result.code !== 200) {
            throw new Error(result.message || '请求失败');
        }

        return result.data;
    }
};

window.hotpotAuth = auth;

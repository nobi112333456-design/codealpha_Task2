// ===== AUTH PAGE LOGIC =====

function switchAuthTab(tab) {
  document.getElementById('form-login').classList.toggle('hidden', tab !== 'login');
  document.getElementById('form-register').classList.toggle('hidden', tab !== 'register');
  document.getElementById('tab-login').classList.toggle('active', tab === 'login');
  document.getElementById('tab-register').classList.toggle('active', tab === 'register');
}

async function handleLogin(e) {
  e.preventDefault();
  const errEl = document.getElementById('login-error');
  const btn = document.getElementById('login-btn');
  errEl.classList.add('hidden');
  btn.disabled = true; btn.textContent = 'Signing in...';

  const username = document.getElementById('login-username').value.trim();
  const password = document.getElementById('login-password').value;

  try {
    const { token, user } = await api.login({ username, password });
    localStorage.setItem('token', token);
    currentUser = user;
    showApp();
    updateSidebarUser();
    navigate('/feed');
    showToast(`Welcome back, ${user.display_name}! 👋`);
  } catch (err) {
    errEl.textContent = err.message;
    errEl.classList.remove('hidden');
  } finally {
    btn.disabled = false; btn.textContent = 'Sign In';
  }
}

async function handleRegister(e) {
  e.preventDefault();
  const errEl = document.getElementById('reg-error');
  const btn = document.getElementById('reg-btn');
  errEl.classList.add('hidden');
  btn.disabled = true; btn.textContent = 'Creating account...';

  const username = document.getElementById('reg-username').value.trim();
  const display_name = document.getElementById('reg-display').value.trim();
  const bio = document.getElementById('reg-bio').value.trim();
  const password = document.getElementById('reg-password').value;

  try {
    const { token, user } = await api.register({ username, display_name, bio, password });
    localStorage.setItem('token', token);
    currentUser = user;
    showApp();
    updateSidebarUser();
    navigate('/feed');
    showToast(`Welcome to Nexus, ${user.display_name}! 🎉`);
  } catch (err) {
    errEl.textContent = err.message;
    errEl.classList.remove('hidden');
  } finally {
    btn.disabled = false; btn.textContent = 'Create Account';
  }
}

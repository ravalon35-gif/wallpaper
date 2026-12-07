const form = document.getElementById('authForm');
const googleBtn = document.getElementById('googleBtn');
const forgotLink = document.getElementById('forgotLink');

document.querySelectorAll('.pw-toggle').forEach((btn) => {
  btn.addEventListener('click', () => {
    const input = btn.parentElement.querySelector('input');
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  });
});

form.addEventListener('input', (e) => e.target.classList.remove('invalid'));

function validate() {
  let ok = true;
  const data = Object.fromEntries(new FormData(form));

  const check = (name, valid) => {
    if (!(name in data)) return;
    const input = form.elements[name];
    input.classList.toggle('invalid', !valid);
    if (!valid) ok = false;
  };

  check('name', data.name?.trim().length >= 2);
  check('email', /^\S+@\S+\.\S+$/.test(data.email || ''));
  check('password', (data.password || '').length >= 6);

  return ok ? data : null;
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const data = validate();
  if (!data) return toast('Please check the highlighted fields');

  // TODO: replace with Firebase Auth
  // login  -> signInWithEmailAndPassword(auth, data.email, data.password)
  // signup -> createUserWithEmailAndPassword(auth, data.email, data.password)
  toast('Authentication is coming soon');
});

googleBtn.addEventListener('click', () => {
  // TODO: signInWithPopup(auth, new GoogleAuthProvider())
  toast('Google sign-in is coming soon');
});

forgotLink?.addEventListener('click', (e) => {
  e.preventDefault();
  // TODO: sendPasswordResetEmail(auth, email)
  toast('Password reset is coming soon');
});

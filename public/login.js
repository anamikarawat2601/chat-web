console.log("Welcome to the login page");

const form = document.getElementById('loginForm');
const roomInput = document.getElementById('room');
const nameInput = document.getElementById('name');
const roomError = document.getElementById('room-error');
const nameError = document.getElementById('name-error');

function clearError(input, errorEl) {
  input.classList.remove('error');
  errorEl.textContent = '';
}

function showError(input, errorEl, message) {
  input.classList.add('error');
  errorEl.textContent = message;
}

roomInput.addEventListener('input', () => clearError(roomInput, roomError));
nameInput.addEventListener('input', () => clearError(nameInput, nameError));

form.addEventListener('submit', (e) => {
  e.preventDefault();
  
  const room = roomInput.value.trim();
  const nickname = nameInput.value.trim();
  let valid = true;

  clearError(roomInput, roomError);
  clearError(nameInput, nameError);

  if (!room) {
    showError(roomInput, roomError, 'Room name is required');
    valid = false;
  }

  if (!nickname) {
    showError(nameInput, nameError, 'Nickname is required');
    valid = false;
  }

  if (!valid) return;

  console.log(`Room: ${room} | Nickname: ${nickname}`);

  localStorage.setItem('room', room);
  localStorage.setItem('nickname', nickname);

  window.location.href = "idx.html";
});

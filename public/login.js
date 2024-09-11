console.log("Welcome to the login page");

const btn = document.getElementById('btn');

btn.addEventListener('click', (e) => {
    e.preventDefault(); // Prevent form submission and page reload
  let nickname = document.getElementById('name').value;

  // If nickname is null or empty, set default value
  if (!nickname) { 
    alert("Please fill in both the room name and nickname to continue."); 
    return;
    //nickname = "unknown";
  }

  console.log(`Nickname: ${nickname}`);

  // Store the nickname in localStorage
  localStorage.setItem('nickname', nickname);

  // Navigate to idx.html
  window.location.href = "idx.html";
});

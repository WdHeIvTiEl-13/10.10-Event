import { initializeApp } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/9.23.0/firebase-auth.js";
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  getDocs,
  addDoc,
  collection,
  query
} from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDkbCU4C6p7hp_5--d3L775ccd6Tn4Ej2Q",
  authDomain: "lottery-ticket-627cd.firebaseapp.com",
  projectId: "lottery-ticket-627cd",
  storageBucket: "lottery-ticket-627cd.firebasestorage.app",
  messagingSenderId: "156664990585",
  appId: "1:156664990585:web:35917184669bd6df0e7da8"
};

// Init Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// DOM elements
const signupPage = document.getElementById("signup-page");
const signinPage = document.getElementById("signin-page");
const profilePage = document.getElementById("profile-page");
const signupForm = document.getElementById("signup-form");
const signinForm = document.getElementById("signin-form");

const profileEmail = document.getElementById("profile-email");
const profileName = document.getElementById("profile-name");
const profilePhone = document.getElementById("profile-phone");
const profileDistrict = document.getElementById("profile-district");
const profileUpazila = document.getElementById("profile-upazila");

const ticketPopup = document.getElementById("ticket-popup");
const addTicketBtn = document.getElementById("add-ticket-btn");
const cancelBtn = document.getElementById("cancel-btn");
const addBtn = document.getElementById("add-btn");
// --- Sign In Function ---
signinForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const email = document.getElementById("signin-email").value;
  const password = document.getElementById("signin-password").value;

  try {
    // Sign in with Firebase Auth
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // Fetch user profile from Firestore
    const userDoc = await getDoc(doc(db, "users", user.uid));
    if (userDoc.exists()) {
      const userData = userDoc.data();
      console.log("User profile:", userData);
      showAlert(`Welcome back, ${userData.name}!`);
      location.reload()
    } else {
      showAlert("No profile data found. Please complete your registration.");
    }

  } catch (error) {
    showAlert("Error: " + error.message);
  }
});


// Handle Sign Up
signupForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;
  const name = document.getElementById("name").value;
  const phone = document.getElementById("phone").value;
  const district = document.getElementById("district").value;
  const upazila = document.getElementById("upazila").value;

  try {
    // Create user in Firebase Auth
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // Save extra details in Firestore
    await setDoc(doc(db, "users", user.uid), {
      email,
      name,
      phone,
      district,
      upazila,
      uid: user.uid,
    });

    showAlert("Account created successfully!");

  } catch (error) {
    showAlert("Error: " + error.message);
  }
});

// --- Switch between Sign In / Sign Up ---
document.getElementById("showSignIn").addEventListener('click', () => {
  document.getElementById("signup-page").style.display = "none";
  document.getElementById("signin-page").style.display = "block";
});

document.getElementById("showSignUp").addEventListener('click', () => {
  document.getElementById("signin-page").style.display = "none";
  document.getElementById("signup-page").style.display = "block";
});

// 🔍 Detect auth state
onAuthStateChanged(auth, async (user) => {
  if (user) {
    // Logged in
    signupPage.classList.add("hidden");
    signinPage.classList.add("hidden");
    profilePage.classList.remove("hidden");

    // Load profile data from Firestore
    const userDoc = await getDoc(doc(db, "users", user.uid));
    if (userDoc.exists()) {
      const data = userDoc.data();
      profileEmail.textContent = data.email;
      profileName.textContent = data.name;
      profilePhone.textContent = data.phone;
      profileDistrict.textContent = data.district;
      profileUpazila.textContent = data.upazila;

      // --- SHOW TICKETS ---
      const ticketsList = document.getElementById("tickets-list"); // Add this <div> in your HTML
      ticketsList.innerHTML = ""; // Clear old data
      const q = query(collection(db, "users", user.uid, "tickets"));
      const ticketsSnap = await getDocs(q);
      ticketsSnap.forEach((docSnap) => {
        const t = docSnap.data();
        const ticketItem = document.createElement("div");
        ticketItem.classList.add("ticket-item");
        ticketItem.textContent = `Ticket: ${t.ticketNo} | VN1: ${t.vn1} | VN2: ${t.vn2}`;
        ticketsList.appendChild(ticketItem);
      });

      // --- ADD TICKET ---
      addBtn.addEventListener("click", async () => {
        const algorithm = (await getDoc(doc(db, "algorithm", "logicVeriables"))).data();
        const sumVar1 = algorithm.sumVariable1;
        const multVar1 = algorithm.multVariable1;

        const sumVar2 = algorithm.sumVariable2;
        const multVar2 = algorithm.multVariable2;

        const ticketNo = parseInt(document.getElementById("ticket-no").value);
        const vn1 = document.getElementById("vn1").value;
        const vn2 = document.getElementById("vn2").value;

        if (ticketNo && vn1 && vn2) {
          let checkVN1 = (ticketNo + sumVar1) * multVar1;
          let checkVN2 = (ticketNo + sumVar2) * multVar2;

          if ((vn1 == checkVN1) && (vn2 == checkVN2)) {
            // 🔹 Check for duplicate in global tickets collection
            const ticketRef = doc(db, "tickets", `${ticketNo}`);
            const existingTicket = await getDoc(ticketRef);

            if (existingTicket.exists()) {
              if (existingTicket.data().uid == user.uid) {
                showAlert("This ticket is already added by you.");
                return;
              } else {
                showAlert("This ticket is already added by someone else.");
                return;
              }
            }

            // Save ticket in user subcollection
            await addDoc(collection(db, "users", user.uid, "tickets"), {
              ticketNo,
              vn1,
              vn2,
              name: data.name,
              phone: data.phone,
              email: data.email,
            });

            // Save in global tickets collection
            await setDoc(ticketRef, {
              ticketNo,
              vn1,
              vn2,
              name: data.name,
              phone: data.phone,
              email: data.email,
              uid: user.uid,
            });

            // Add to UI immediately
            const ticketItem = document.createElement("div");
            ticketItem.classList.add("ticket-item");
            ticketItem.textContent = `Ticket: ${ticketNo} | VN1: ${vn1} | VN2: ${vn2}`;
            ticketsList.appendChild(ticketItem);

            showAlert(`✅ Ticket Added!\nNo: ${ticketNo}\nVN1: ${vn1}\nVN2: ${vn2}`);
            ticketPopup.classList.add("hidden");
            document.getElementById("ticket-no").value = "";
            document.getElementById("vn1").value = "";
            document.getElementById("vn2").value = "";
          } else {
            showAlert("❌ Incorrect verification number.");
          }
        } else {
          showAlert("⚠️ Please fill all fields.");
        }
      });
    }
    const contactInfo = (await getDoc(doc(db, "algorithm", "contactInfo"))).data();
    const contactEmail = document.getElementById("contact-email");
    const contactFB = document.getElementById("contact-facebook");
    const contactWA = document.getElementById("contact-whatsapp");
    contactFB.innerHTML = `<a target="_blank" href="${contactInfo.facebookLink}">${contactInfo.facebookPage}</a> `;
    contactEmail.textContent = contactInfo.email;
    contactWA.textContent = contactInfo.whatsApp;
    const aboutHTML = document.getElementById("about");
    aboutHTML.innerHTML = `${contactInfo.aboutHTML}`;
  } else {
    // Not logged in
    signupPage.classList.remove("hidden");
    profilePage.classList.add("hidden");
  }
});

// Open Ticket Popup
addTicketBtn.addEventListener("click", () => {
  ticketPopup.classList.remove("hidden");
});

// Cancel Popup
cancelBtn.addEventListener("click", () => {
  ticketPopup.classList.add("hidden");
});

// Sign Out function
document.getElementById("signout-btn").addEventListener("click", async () => {
  try {
    await signOut(auth);
    showAlert("You have signed out.");
    document.getElementById("profile-page").style.display = "none";
    document.getElementById("signin-page").style.display = "none";
    document.getElementById("signup-page").style.display = "block";
  } catch (error) {
    showAlert("Error signing out: " + error.message);
  }
});

// About Modal Control
const aboutIcon = document.getElementById("about-icon");
const aboutModal = document.getElementById("about-modal");
const closeAbout = document.getElementById("close-about");

aboutIcon.addEventListener("click", () => {
  aboutModal.style.display = "block";
});

closeAbout.addEventListener("click", () => {
  aboutModal.style.display = "none";
});

window.addEventListener("click", (event) => {
  if (event.target === aboutModal) {
    aboutModal.style.display = "none";
  }
});

// Custom Alert Function
function showAlert(message) {
  document.getElementById("custom-alert-message").innerText = message;
  document.getElementById("custom-alert").style.display = "flex";
}

// Close Custom Alert
document.getElementById("closeAlert").addEventListener('click', () => {
  document.getElementById("custom-alert").style.display = "none";
})
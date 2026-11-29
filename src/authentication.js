import { auth, db } from "/src/firebaseConfig.js";

import {
    doc,
    setDoc,
    serverTimestamp
} from "firebase/firestore";

import {
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    updateProfile,
    onAuthStateChanged,
    signOut
} from "firebase/auth";

// Register a new user.
export async function signupUser(name, email, password) {

    // Create a new account using the user's email and password.
    const userCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        password
    );

    // Get the newly created user's account information.
    const user = userCredential.user;

    // Save the user's name in their Firebase Authentication profile.
    await updateProfile(user, {
        displayName: name
    });

    // Create a reference to the user's document in the Firestore users collection.
    const userRef = doc(db, "users", user.uid);

    // Save the user's profile information in Firestore.
    await setDoc(userRef, {
        userID: user.uid,
        name: name,
        email: email,
        dailyBudget: 20,

        // Store the user's food preferences as empty arrays initially.
        foodAllergies: [],
        nutritionalNeeds: [],
        dietaryRestrictions: [],

        // Store the user's favourite meal IDs.
        favorites: [],

        // Record when the account was created.
        createdAt: serverTimestamp()
    });

    // Return the newly created user.
    return user;
}

// Log in an existing user.
export async function loginUser(email, password) {

    // Check the user's email and password with Firebase Authentication.
    const userCredential = await signInWithEmailAndPassword(
        auth,
        email,
        password
    );

    // Return the authenticated user's information.
    return userCredential.user;
}

// Log out the currently logged-in user.
export async function logoutUser() {

    // Sign the user out of Firebase Authentication.
    await signOut(auth);

    // Redirect the user to the home page.
    window.location.href = "index.html";
}

// Check when the user's authentication status changes.
export function onAuthReady(callback) {

    // Run the callback when Firebase detects an authentication change.
    return onAuthStateChanged(auth, callback);
}

// Check if a user is logged in before allowing access to a page.
export function requireAuth(callback) {

    // Listen for changes to the user's login status.
    return onAuthStateChanged(auth, (user) => {

        // If no user is logged in, redirect to the login page.
        if (!user) {
            window.location.href = "login.html";
            return;
        }

        // If a user is logged in, run the callback and pass their information.
        callback(user);
    });
}

// Show a friendly message when Firebase returns an authentication error.
export function authErrorMessage(error) {

    // Get the error code returned by Firebase.
    const code = error.code;

    // Check the error code and return a message the user can understand.
    if (code === "auth/invalid-credential") {
        return "Wrong email or password.";
    }

    if (code === "auth/invalid-email") {
        return "Please enter a valid email address.";
    }

    if (code === "auth/email-already-in-use") {
        return "This email is already registered.";
    }

    if (code === "auth/weak-password") {
        return "Your password must contain at least 6 characters.";
    }

    if (code === "auth/too-many-requests") {
        return "Too many attempts. Try again later.";
    }

    if (code === "auth/network-request-failed") {
        return "Network error. Please try again.";
    }

    // Return a general message if the error is not listed above.
    return "Something went wrong. Please try again.";
}
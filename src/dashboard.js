import { db } from "./firebaseConfig.js";
import { doc, getDoc } from "firebase/firestore";

// Load the logged-in user's profile information from Firestore.
export async function loadUserProfile(user) {

    // Reference the user's document in the users collection.
    // The document ID is the user's unique Firebase ID.
    const userRef = doc(db, "users", user.uid);

    // Retrieve the user's document from Firestore.
    const userSnapshot = await getDoc(userRef);

    // Get the user's profile information.
    let profile = {};

    // Check whether the user's document exists.
    if (userSnapshot.exists()) {
        // Store the document data in the profile variable.
        profile = userSnapshot.data();
    }

    // Find the HTML element where the user's name will appear.
    const nameElement = document.getElementById("name-goes-here");

    // Check that the name element exists before updating it.
    if (nameElement) {
        // Display the name saved in Firestore.
        // If no name is saved, use the Firebase display name.
        // If that is also unavailable, display "friend".
        nameElement.textContent = profile.name || user.displayName || "friend";
    }

    // Find the HTML element where the daily budget will appear.
    const budgetElement = document.getElementById("dailyBudget");

    // Check that the budget element exists before updating it.
    if (budgetElement) {
        // Convert the saved daily budget into a number.
        // If no budget is saved, use the default value of $20.
        const budget = Number(profile.dailyBudget ?? 20);

        // Display the budget with two decimal places.
        budgetElement.textContent = `$${budget.toFixed(2)}`;
    }
}
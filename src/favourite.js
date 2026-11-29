import { db } from "./firebaseConfig.js";
import { requireAuth } from "./authentication.js";

import {
    doc,
    getDoc,
    updateDoc,
    arrayRemove
} from "firebase/firestore";

// Get the HTML elements where saved meals and messages will appear.
const savedMealsContainer = document.getElementById("savedMealsContainer");
const savedMealsMessage = document.getElementById("savedMealsMessage");

// Check that the user is logged in before loading saved meals.
requireAuth(async (user) => {
    try {
        // Display the meals saved by the logged-in user.
        await displaySavedMeals(user);
    } catch (error) {
        // Display an error in the console if loading fails.
        console.error("Error loading saved meals:", error);

        // Show a friendly message on the page.
        savedMealsMessage.textContent = "We couldn't load your saved meals. Please try again.";
    }
});

// Create an HTML element and add text to it.
function createText(tag, className, text) {
    const element = document.createElement(tag);

    // Add the Bootstrap or CSS classes.
    element.className = className;

    // Set the text displayed inside the element.
    element.textContent = text;

    return element;
}

// Retrieve and display the user's saved meals.
async function displaySavedMeals(user) {

    // Check that the required HTML elements exist.
    if (!savedMealsContainer || !savedMealsMessage) {
        console.error("Saved meals page elements not found.");
        return;
    }

    // Clear previously displayed meals.
    savedMealsContainer.innerHTML = "";

    // Show a loading message while retrieving the meals.
    savedMealsMessage.textContent = "Loading your saved meals...";

    // Reference the logged-in user's document in Firestore.
    const userRef = doc(db, "users", user.uid);

    // Retrieve the user's profile document.
    const userSnapshot = await getDoc(userRef);

    // Check whether the user's document exists.
    if (!userSnapshot.exists()) {
        savedMealsMessage.textContent = "You haven't saved any meals yet.";
        return;
    }

    // Get the list of favourite meal IDs from the user's profile.
    // If there are no favourites, use an empty array.
    const favorites = userSnapshot.data().favorites || [];

    // Check whether the user has saved any meals.
    if (favorites.length === 0) {
        savedMealsMessage.textContent = "You haven't saved any meals yet.";
        return;
    }

    // Keep track of how many meals are successfully displayed.
    let mealCount = 0;

    // Get and display each saved meal.
    for (const mealId of favorites) {

        // Use the meal ID to reference its document in the meals collection.
        const mealRef = doc(db, "meals", mealId);

        // Retrieve the meal document from Firestore.
        const mealSnapshot = await getDoc(mealRef);

        // Skip the meal if its document no longer exists.
        if (!mealSnapshot.exists()) {
            continue;
        }

        // Get the meal information from the document.
        const meal = mealSnapshot.data();

        // Convert the estimated cost from cents into dollars.
        const cost = Number(meal.estimatedCost || 0) / 100;

        // Create a Bootstrap column for the meal card.
        const column = document.createElement("div");
        column.className = "col-12 col-md-6 col-lg-4";

        // Create the meal card.
        const card = document.createElement("div");
        card.className = "card h-100 shadow-sm";

        // Display the meal image if one is available.
        if (meal.imageUrl) {
            const image = document.createElement("img");

            image.src = meal.imageUrl;
            image.alt = meal.mealName || "Saved meal";
            image.className = "card-img-top";
            image.style.height = "200px";
            image.style.objectFit = "cover";

            card.appendChild(image);

        } else {
            // Display a placeholder when the meal has no image.
            const placeholder = createText(
                "div",
                "bg-light text-secondary text-center p-5",
                "No image available"
            );

            card.appendChild(placeholder);
        }

        // Create the section that holds the meal information.
        const cardBody = document.createElement("div");
        cardBody.className = "card-body d-flex flex-column";

        // Display the meal name.
        const title = createText(
            "h5",
            "card-title fw-bold",
            meal.mealName || "Untitled meal"
        );

        // Display the meal type.
        const type = createText(
            "p",
            "text-success mb-2",
            meal.mealType || "Meal"
        );

        // Display the meal description.
        const description = createText(
            "p",
            "card-text text-secondary",
            meal.description || "No description available."
        );

        // Display the meal's calories and protein.
        const nutrition = createText(
            "p",
            "card-text small",
            `${meal.calories || 0} calories | ${meal.protein || 0}g protein`
        );

        // Display the estimated cost with two decimal places.
        const costText = createText(
            "h5",
            "fw-bold",
            `$${cost.toFixed(2)}`
        );

        // Apply the AffordableEats dark green colour.
        costText.style.color = "#183D2B";

        // Display the meal preparation time.
        const time = createText(
            "p",
            "text-secondary small",
            `Preparation time: ${meal.preparationTime || "N/A"} minutes`
        );

        // Create a button to remove the meal from the Saved page.
        const removeButton = createText(
            "button",
            "btn btn-outline-danger btn-sm mt-auto",
            "Remove from Saved"
        );

        // Set the button type so it does not submit a form.
        removeButton.type = "button";

        // Run this function when the user clicks the remove button.
        removeButton.addEventListener("click", async () => {

            // Disable the button to prevent repeated clicks.
            removeButton.disabled = true;

            try {
                // Remove this meal ID from the user's favourites array.
                await updateDoc(userRef, {
                    favorites: arrayRemove(mealId)
                });

                // Refresh the page to show the updated saved meals.
                await displaySavedMeals(user);

            } catch (error) {
                // Display an error if the meal could not be removed.
                console.error("Error removing saved meal:", error);
                alert("We couldn't remove this meal. Please try again.");

                // Enable the button again so the user can retry.
                removeButton.disabled = false;
            }
        });

        // Add all the meal information and button to the card body.
        cardBody.append(
            title,
            type,
            description,
            nutrition,
            costText,
            time,
            removeButton
        );

        // Add the card body to the card.
        card.appendChild(cardBody);

        // Add the card to its Bootstrap column.
        column.appendChild(card);

        // Display the completed card on the Saved page.
        savedMealsContainer.appendChild(column);

        // Increase the number of displayed meals.
        mealCount++;
    }

    // Show a message if none of the saved meal documents were available.
    if (mealCount === 0) {
        savedMealsMessage.textContent = "You haven't saved any available meals yet.";
    } else {
        // Clear the loading message when meals are displayed.
        savedMealsMessage.textContent = "";
    }
}
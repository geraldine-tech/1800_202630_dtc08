
// Import the Firestore database connection.
import { db } from "./firebaseConfig.js";

// Import functions for finding and retrieving a Firestore document.
import { doc, getDoc } from "firebase/firestore";

// Get the mealId from the URL.
// This tells the page which meal the user clicked on.
const urlParams = new URLSearchParams(window.location.search);
const mealId = urlParams.get("mealId");

// Get the HTML elements where meal details will be displayed.
const mealDetails = document.getElementById("mealDetails");
const backButton = document.getElementById("backButton");

// Create a text element and add it to the meal details container.
function addText(tag, className, text) {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = text;

    // Add the new element to the meal details page.
    mealDetails.appendChild(element);
}

// Retrieve and display the selected meal from Firestore.
async function loadMealDetails() {

    // Check that the HTML container for meal details exists.
    if (!mealDetails) {
        console.error("Meal details container not found.");
        return;
    }

    // Check whether a meal ID was provided in the URL.
    if (!mealId) {
        mealDetails.textContent = "No meal was selected.";
        return;
    }

    // Show a loading message while retrieving the meal.
    mealDetails.textContent = "Loading meal...";

    try {
        // Create a reference to the selected meal document.
        const mealRef = doc(db, "meals", mealId);

        // Retrieve the meal document from Firestore.
        const mealSnapshot = await getDoc(mealRef);

        // Check whether the selected meal exists.
        if (!mealSnapshot.exists()) {
            mealDetails.textContent = "This meal could not be found.";
            return;
        }

        // Get the meal information from the Firestore document.
        const meal = mealSnapshot.data();

        // Clear the loading message before displaying the meal.
        mealDetails.innerHTML = "";

        // Display the meal picture if an image URL is available.
        if (meal.imageUrl) {
            const image = document.createElement("img");
            image.src = meal.imageUrl;
            image.alt = meal.mealName || "Meal picture";
            image.className = "img-fluid rounded-3 mb-4 w-100";
            image.style.maxHeight = "350px";
            image.style.objectFit = "cover";

            mealDetails.appendChild(image);
        }

        // Display the meal name and meal type.
        addText("h2", "fw-bold mb-2", meal.mealName || "Untitled Meal");
        addText("p", "text-muted", meal.mealType || "Meal");

        // Display the meal description.
        addText("h5", "fw-bold mt-4", "About this meal");
        addText("p", "", meal.description || "No description available.");

        // Create a heading for the ingredients section.
        addText("h5", "fw-bold mt-4", "Ingredients");

        // Create an unordered list to display the ingredients.
        const ingredientsList = document.createElement("ul");
        const ingredients = meal.ingredients || [];

        // Add each ingredient as a list item.
        if (ingredients.length > 0) {
            ingredients.forEach((ingredient) => {
                const item = document.createElement("li");
                item.textContent = ingredient;
                ingredientsList.appendChild(item);
            });
        } else {
            // Display a message if no ingredients are available.
            const item = document.createElement("li");
            item.textContent = "No ingredients listed.";
            ingredientsList.appendChild(item);
        }

        mealDetails.appendChild(ingredientsList);

        // Convert the estimated cost from cents into dollars.
        const cost = Number(meal.estimatedCost || 0) / 100;

        // Display the meal's nutrition and cost information.
        addText("h5", "fw-bold mt-4", "Nutrition and Cost");
        addText("p", "", `Estimated Cost: $${cost.toFixed(2)}`);
        addText("p", "", `Calories: ${meal.calories || 0}`);
        addText("p", "", `Protein: ${meal.protein || 0}g`);
        addText("p", "", `Preparation Time: ${meal.preparationTime || 0} minutes`);
        addText("p", "", `Servings: ${meal.servings || "Not specified"}`);

        // Create a heading for the dietary information section.
        addText("h5", "fw-bold mt-4", "Dietary Information");

        // Create a container for the dietary tags.
        const tagContainer = document.createElement("div");
        const tags = meal.dietaryTags || [];

        // Display each dietary tag as a Bootstrap badge.
        if (tags.length > 0) {
            tags.forEach((tag) => {
                const badge = document.createElement("span");
                badge.className = "badge bg-success me-2 mb-2";
                badge.textContent = tag;
                tagContainer.appendChild(badge);
            });
        } else {
            // Display a message if the meal has no dietary tags.
            tagContainer.textContent = "No dietary tags available.";
        }

        mealDetails.appendChild(tagContainer);

    } catch (error) {
        // Display an error if the meal cannot be retrieved from Firestore.
        console.error("Error loading meal details:", error);
        mealDetails.textContent = "Unable to load this meal. Please try again later.";
    }
}

// Run the function to load the selected meal when the page opens.
loadMealDetails();

// Set up the Back button.
if (backButton) {
    backButton.addEventListener("click", () => {
        // Return the user to the previous page.
        window.history.back();
    });
}

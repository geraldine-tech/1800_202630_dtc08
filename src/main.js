
// Import Bootstrap's Modal so the Add Meal window can open and close.
import { Modal } from "bootstrap";

// Import the function that checks whether a user is logged in.
import { requireAuth } from "./authentication.js";

// Import the function that loads the logged-in user's profile.
import { loadUserProfile } from "./dashboard.js";

// Import the functions that display public meals and the user's meals.
import { loadMeals, loadMyMeals } from "./meals.js";

// Import the function that handles submitting a new meal.
import { setupAddMealForm } from "./mealSubmission.js";

// Get the dashboard elements from the HTML page.
const mealMessage = document.getElementById("mealMessage");
const addMealBtn = document.getElementById("addMealBtn");
const addMealModalElement = document.getElementById("addMealModal");

// Open the Add Meal modal when the user clicks the button.
if (addMealBtn && addMealModalElement) {
    // Get the existing Bootstrap modal or create one if needed.
    const addMealModal = Modal.getOrCreateInstance(addMealModalElement);

    // Listen for a click on the Add Meal button.
    addMealBtn.addEventListener("click", () => {
        addMealModal.show();
    });
}

// Load the dashboard only after the user has been authenticated.
requireAuth(async (user) => {
    try {
        // Display the logged-in user's profile information.
        await loadUserProfile(user);

        // Load public meals from the Firestore meals collection.
        await loadMeals(user);

        // Load meals submitted by the logged-in user.
        await loadMyMeals(user);

        // Set up the form so the user can submit a new meal.
        setupAddMealForm(user);

        // Listen for an event that is sent after a meal is successfully added.
        window.addEventListener("myMealsUpdated", async () => {
            try {
                // Refresh My Meals so the newly submitted meal appears.
                await loadMyMeals(user);
            } catch (error) {
                // Display an error in the console if refreshing fails.
                console.error("Error refreshing meals:", error);
            }
        });

    } catch (error) {
        // Display an error if the dashboard cannot load.
        console.error("Dashboard error:", error);

        // Show an error message on the page.
        if (mealMessage) {
            mealMessage.textContent =
                "We couldn't load your dashboard. Please try again.";
        }
    }
});

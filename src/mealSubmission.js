
// Import Bootstrap's Modal so the form can close after submission.
import { Modal } from "bootstrap";

// Import the Firestore database connection.
import { db } from "./firebaseConfig.js";

// Import Firestore functions for saving and updating documents.
import {
    doc,
    collection,
    addDoc,
    updateDoc,
    arrayUnion,
    serverTimestamp
} from "firebase/firestore";

// Collect the meal information entered by the user in the form.
function getMealFormData() {
    return {
        // Get the meal name and remove extra spaces.
        mealName: document.getElementById("mealName").value.trim(),

        // Get the selected meal type.
        mealType: document.getElementById("mealType").value,

        // Get the meal description.
        description: document.getElementById("mealDescription").value.trim(),

        // Split the ingredients into an array using commas.
        ingredients: document.getElementById("mealIngredients").value.split(",").map(item => item.trim()),

        // Get the cooking instructions.
        instructions: document.getElementById("mealInstructions").value.trim(),

        // Convert the estimated cost into cents before saving.
        estimatedCost: Math.round(Number(document.getElementById("estimatedCost").value) * 100),

        // Get the preparation time in minutes.
        preparationTime: Number(document.getElementById("preparationTime").value),

        // Get the calorie information.
        calories: Number(document.getElementById("calories").value),

        // Get the protein amount.
        protein: Number(document.getElementById("protein").value),

        // Get the number of servings.
        servings: Number(document.getElementById("servings").value)
    };
}

// Resize the uploaded picture and convert it into a Base64 string.
function resizeImage(file, maxSize = 600) {
    // Return a Promise because loading and resizing an image takes time.
    return new Promise(function (resolve, reject) {
        const img = new Image();

        // Run this function after the image has loaded.
        img.onload = function () {

            // Calculate a scale that keeps the image within the maximum size.
            const scale = Math.min(1, maxSize / Math.max(img.width, img.height));

            // Create a canvas to resize the image.
            const canvas = document.createElement("canvas");
            canvas.width = img.width * scale;
            canvas.height = img.height * scale;

            // Draw the resized image onto the canvas.
            canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);

            // Convert the image into a JPEG Base64 string.
            resolve(canvas.toDataURL("image/jpeg", 0.7));
        };

        // Reject the Promise if the image cannot be loaded.
        img.onerror = reject;

        // Create a temporary URL so the browser can read the uploaded file.
        img.src = URL.createObjectURL(file);
    });
}

// Save the submitted meal and add its document ID to the user's myMeals array.
async function saveUserMeal(user, mealData) {

    // Create a new meal document in the Firestore meals collection.
    const mealRef = await addDoc(collection(db, "meals"), {
        mealName: mealData.mealName,
        mealType: mealData.mealType,
        description: mealData.description,
        ingredients: mealData.ingredients,
        instructions: mealData.instructions,
        estimatedCost: mealData.estimatedCost,
        preparationTime: mealData.preparationTime,
        calories: mealData.calories,
        protein: mealData.protein,
        servings: mealData.servings,
        image: mealData.image,

        // Store the ID of the user who submitted the meal.
        userID: user.uid,

        // Save the date and time when the meal was created.
        createdAt: serverTimestamp()
    });

    // Get the logged-in user's profile document.
    const userRef = doc(db, "users", user.uid);

    // Add the new meal document ID to the user's myMeals array.
    // arrayUnion prevents the same ID from being added more than once.
    await updateDoc(userRef, {
        myMeals: arrayUnion(mealRef.id)
    });
}

// Set up the Add Meal form and handle its submission.
export function setupAddMealForm(user) {
    // Get the form, submit button, modal, and image input from the HTML.
    const form = document.getElementById("addMealForm");
    const submitButton = document.getElementById("submitMealBtn");
    const modalElement = document.getElementById("addMealModal");
    const imageInput = document.getElementById("mealImage");

    // Check that all required HTML elements exist before continuing.
    if (!form || !submitButton || !modalElement || !imageInput) {
        console.error("Add Meal form elements were not found.");
        return;
    }

    // Get the Bootstrap modal instance.
    const mealModal = Modal.getOrCreateInstance(modalElement);

    // Listen for a click on the Submit Meal button.
    submitButton.addEventListener("click", async function () {

        // Check the form's required fields before continuing.
        if (!form.reportValidity()) {
            return;
        }

        // Get the selected image file.
        const imageFile = imageInput.files[0];

        // Check that the user selected a valid image.
        if (!imageFile || !imageFile.type.startsWith("image/")) {
            alert("Please select a valid meal picture.");
            return;
        }

        // Make sure the uploaded image is smaller than 5 MB.
        if (imageFile.size > 5 * 1024 * 1024) {
            alert("Your image must be smaller than 5 MB.");
            return;
        }

        // Disable the button to prevent multiple submissions.
        submitButton.disabled = true;
        submitButton.textContent = "Saving Meal...";

        try {
            // Collect the information entered in the form.
            const mealData = getMealFormData();

            // Resize the uploaded image before saving it.
            mealData.image = await resizeImage(imageFile);

            // Save the meal in Firestore and link it to the user.
            await saveUserMeal(user, mealData);

            // Let the user know that the meal was saved successfully.
            alert("Your meal has been added successfully!");

            // Clear the form and close the modal.
            form.reset();
            mealModal.hide();

            // Send an event so main.js can refresh the My Meals section.
            window.dispatchEvent(new CustomEvent("myMealsUpdated"));

        } catch (error) {
            // Display the error in the console if saving fails.
            console.error("Error saving meal:", error);

            // Show an error message to the user.
            alert("Unable to save your meal. Please try again.");

        } finally {
            // Re-enable the button whether saving succeeded or failed.
            submitButton.disabled = false;
            submitButton.textContent = "Submit Meal";
        }
    });
}

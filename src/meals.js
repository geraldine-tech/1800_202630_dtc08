
// Import the Firestore database connection.
import { db } from "./firebaseConfig.js";

// Import Firestore functions used to read and update meal information.
import {
    doc,
    getDoc,
    collection,
    getDocs,
    updateDoc,
    arrayUnion,
    arrayRemove
} from "firebase/firestore";

// Create an HTML element and add text and CSS classes to it.
function createText(tag, className, text) {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = text;

    return element;
}

// Create an image element for a meal card.
function createMealImage(meal, altText) {
    // Use the image field or imageUrl field if one is available.
    const imageSource = meal.image || meal.imageUrl;

    // Do not create an image if the meal has no picture.
    if (!imageSource) {
        return null;
    }

    const image = document.createElement("img");
    image.src = imageSource;
    image.alt = meal.mealName || altText;
    image.className = "card-img-top";

    // Set the image height and make it fit inside the card.
    image.style.height = "190px";
    image.style.objectFit = "cover";

    return image;
}

// Get the IDs of meals that the logged-in user has favourited.
async function getFavoriteMealIds(user) {
    // Find the user's document in the users collection.
    const userRef = doc(db, "users", user.uid);
    const userSnapshot = await getDoc(userRef);

    // Return the favourites array if the user's document exists.
    if (userSnapshot.exists()) {
        return userSnapshot.data().favorites || [];
    }

    // Return an empty array if the user has no profile document.
    return [];
}

// Create a button that lets the user favourite or unfavourite a meal.
function createFavoriteButton(user, mealId, favorites) {
    const button = document.createElement("button");

    button.type = "button";
    button.className = "btn btn-outline-danger btn-lg";
    button.style.fontSize = "1.5rem";
    button.style.padding = "0.25rem 1rem";

    // Show a filled heart if the meal is already favourited.
    button.textContent = favorites.includes(mealId) ? "♥" : "♡";

    // Listen for clicks on the favourite button.
    button.addEventListener("click", async (event) => {
        // Stop the click from opening the meal card.
        event.stopPropagation();

        // Get the current user's Firestore document.
        const userRef = doc(db, "users", user.uid);

        try {
            // Check whether the meal is already in the favourites array.
            if (favorites.includes(mealId)) {

                // Remove the meal ID from the user's favourites in Firestore.
                await updateDoc(userRef, {
                    favorites: arrayRemove(mealId)
                });

                // Update the local array and change the heart to empty.
                favorites.splice(favorites.indexOf(mealId), 1);
                button.textContent = "♡";

            } else {

                // Add the meal ID to the user's favourites in Firestore.
                await updateDoc(userRef, {
                    favorites: arrayUnion(mealId)
                });

                // Update the local array and change the heart to filled.
                favorites.push(mealId);
                button.textContent = "♥";
            }

        } catch (error) {
            // Display an error if updating favourites fails.
            console.error("Error updating favourites:", error);
        }
    });

    return button;
}

// Load public meals from the meals collection.
export async function loadMeals(user) {
    // Get the HTML elements used to display and search meals.
    const container = document.getElementById("mealsContainer");
    const message = document.getElementById("mealMessage");
    const search = document.getElementById("mealSearch");
    const searchMessage = document.getElementById("searchMessage");

    // Stop if the meal container does not exist on the page.
    if (!container) {
        console.error("Meals container not found.");
        return;
    }

    // Tell the user that meals are being loaded.
    if (message) {
        message.textContent = "Loading meals...";
    }

    try {
        // Retrieve all meal documents from the Firestore meals collection.
        const mealsSnapshot = await getDocs(collection(db, "meals"));

        // Retrieve the logged-in user's favourite meal IDs.
        const favorites = await getFavoriteMealIds(user);

        // Clear the container before displaying the meals.
        container.innerHTML = "";

        if (searchMessage) {
            searchMessage.textContent = "";
        }

        // Store meal card information so it can be used for searching.
        const mealCards = [];

        // Go through each meal document returned by Firestore.
        mealsSnapshot.forEach((mealDoc) => {
            const meal = mealDoc.data();

            // Skip meals submitted by individual users.
            // These meals are displayed separately under My Meals.
            if (meal.userID) {
                return;
            }

            // Get the document ID and convert the cost from cents to dollars.
            const mealId = mealDoc.id;
            const cost = Number(meal.estimatedCost || 0) / 100;

            // Create a column to hold the meal card.
            const column = document.createElement("div");
            column.className = "col-md-6 col-lg-4 mb-4";

            // Create the main meal card.
            const card = document.createElement("div");
            card.className = "card meal-card h-100 shadow-sm";
            card.style.cursor = "pointer";

            // Open the meal details page when the card is clicked.
            card.addEventListener("click", () => {
                window.location.href =
                    "learn.html?mealId=" + encodeURIComponent(mealId);
            });

            // Create and add the meal picture if one exists.
            const image = createMealImage(meal, "Meal picture");

            if (image) {
                card.appendChild(image);
            }

            // Create the section that holds the meal information.
            const cardBody = document.createElement("div");
            cardBody.className = "card-body";
            cardBody.style.position = "relative";

            // Display the meal name.
            cardBody.appendChild(
                createText("h5", "card-title", meal.mealName || "Untitled Meal")
            );

            // Display the meal type.
            cardBody.appendChild(
                createText("p", "text-success", meal.mealType || "Meal")
            );

            // Display calories and protein information.
            cardBody.appendChild(
                createText(
                    "p",
                    "",
                    `${meal.calories || 0} calories | ${meal.protein || 0}g protein`
                )
            );

            // Display the estimated cost in dollars.
            cardBody.appendChild(
                createText("p", "fw-bold", `$${cost.toFixed(2)}`)
            );

            // Display how long the meal takes to prepare.
            cardBody.appendChild(
                createText(
                    "p",
                    "",
                    `Preparation time: ${meal.preparationTime || 0} minutes`
                )
            );

            // Convert the ingredients array into readable text.
            const ingredients = Array.isArray(meal.ingredients)
                ? meal.ingredients.join(", ")
                : meal.ingredients || "";

            // Display the meal ingredients.
            cardBody.appendChild(
                createText("p", "", "Ingredients: " + ingredients)
            );

            // Create a container for dietary tags.
            const tags = document.createElement("div");

            // Display each dietary tag if the meal has any.
            if (Array.isArray(meal.dietaryTags)) {
                meal.dietaryTags.forEach((tag) => {
                    const badge = createText(
                        "span",
                        "badge bg-success me-1",
                        tag
                    );

                    tags.appendChild(badge);
                });
            }

            cardBody.appendChild(tags);

            // Create a visible button to open the meal details page.
            const viewButton = createText(
                "button",
                "btn btn-success w-100 mt-3",
                "View Meal Details"
            );

            viewButton.type = "button";

            // Open the selected meal's details when the button is clicked.
            viewButton.addEventListener("click", (event) => {
                // Prevent the card click event from running as well.
                event.stopPropagation();

                window.location.href =
                    "learn.html?mealId=" + encodeURIComponent(mealId);
            });

            // Add the View Meal Details button to the card.
            cardBody.appendChild(viewButton);

            // Create a container for the favourite button.
            const favoriteContainer = document.createElement("div");

            favoriteContainer.className =
                "border-top pt-3 mt-3 d-flex justify-content-end";

            // Add the favourite button to the meal card.
            favoriteContainer.appendChild(
                createFavoriteButton(user, mealId, favorites)
            );

            // Add the favourite button and meal information to the card.
            cardBody.appendChild(favoriteContainer);
            card.appendChild(cardBody);
            column.appendChild(card);
            container.appendChild(column);

            // Combine meal details into one string for the search feature.
            const searchText =
                (meal.mealName || "") + " " +
                (meal.mealType || "") + " " +
                ingredients;

            // Save the card element and its searchable text.
            mealCards.push({
                element: column,
                text: searchText.toLowerCase()
            });
        });

        // Show a message if there are no public meals to display.
        if (message) {
            message.textContent = container.children.length === 0
                ? "No meals are available at the moment."
                : "";
        }

        // Set up the meal search feature.
        if (search) {
            search.oninput = function () {
                // Get the search text and convert it to lowercase.
                const searchTerm = search.value.toLowerCase().trim();
                let visibleMeals = 0;

                // Check whether each meal matches the search.
                mealCards.forEach((mealCard) => {
                    if (mealCard.text.includes(searchTerm)) {
                        mealCard.element.style.display = "";
                        visibleMeals++;
                    } else {
                        mealCard.element.style.display = "none";
                    }
                });

                // Show a message if no meals match the search.
                if (searchMessage) {
                    searchMessage.textContent = visibleMeals === 0
                        ? "No meals found. Try another search."
                        : "";
                }
            };
        }

    } catch (error) {
        // Display an error if Firestore cannot load the meals.
        console.error("Error loading meals:", error);

        if (message) {
            message.textContent = "Unable to load meals. Please try again.";
        }
    }
}

// Load meals submitted by the currently logged-in user.
export async function loadMyMeals(user) {
    const container = document.getElementById("myMealsContainer");
    const message = document.getElementById("myMealsMessage");

    // Stop if the My Meals container is not on the page.
    if (!container) {
        console.error("My Meals container not found.");
        return;
    }

    // Tell the user that their meals are being loaded.
    if (message) {
        message.textContent = "Loading your meals...";
    }

    try {
        // Get the logged-in user's profile document.
        const userRef = doc(db, "users", user.uid);
        const userSnapshot = await getDoc(userRef);

        // Get the meal IDs stored in the user's myMeals array.
        const myMealIds = userSnapshot.exists()
            ? userSnapshot.data().myMeals || []
            : [];

        // Clear the container before displaying the user's meals.
        container.innerHTML = "";

        // Show a message if the user has not submitted any meals.
        if (myMealIds.length === 0) {
            if (message) {
                message.textContent = "You haven't added any meals yet.";
            }
            return;
        }

        // Retrieve each meal document using its ID.
        for (const mealId of myMealIds) {
            const mealRef = doc(db, "meals", mealId);
            const mealSnapshot = await getDoc(mealRef);

            // Skip the meal if its document no longer exists.
            if (!mealSnapshot.exists()) {
                continue;
            }

            const meal = mealSnapshot.data();

            // Only display meals that belong to the logged-in user.
            if (meal.userID !== user.uid) {
                continue;
            }

            // Convert the meal cost from cents to dollars.
            const cost = Number(meal.estimatedCost || 0) / 100;

            // Create a column and card for the user's meal.
            const column = document.createElement("div");
            column.className = "col-12 col-md-6 col-lg-4";

            const card = document.createElement("div");
            card.className = "card h-100 shadow-sm";

            // Create and add the meal image if one exists.
            const image = createMealImage(meal, "My meal");

            if (image) {
                image.style.height = "200px";
                card.appendChild(image);
            }

            // Create the section that displays the meal details.
            const cardBody = document.createElement("div");
            cardBody.className = "card-body";

            // Display the meal name.
            cardBody.appendChild(
                createText("h5", "card-title", meal.mealName || "Untitled Meal")
            );

            // Display the meal description.
            cardBody.appendChild(
                createText("p", "", meal.description || "")
            );

            // Display the meal type, cost, and preparation time.
            cardBody.appendChild(
                createText(
                    "p",
                    "",
                    `${meal.mealType || "Meal"} | $${cost.toFixed(2)} | ${meal.preparationTime || 0} minutes`
                )
            );

            card.appendChild(cardBody);
            column.appendChild(card);
            container.appendChild(column);
        }

        // Show a message if none of the user's meals could be displayed.
        if (message) {
            message.textContent = container.children.length === 0
                ? "You haven't added any meals yet."
                : "";
        }

    } catch (error) {
        // Display an error if the user's meals cannot be loaded.
        console.error("Error loading your meals:", error);

        if (message) {
            message.textContent = "We couldn't load your meals. Please try again.";
        }
    }
}

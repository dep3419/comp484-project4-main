/*
Main Features:
1. Load and initialize Google Maps.
2. Disable map panning and zooming.
3. Display five CSUN building questions.
4. Detect double-click answers.
5. Support a two-tap alternative for touchscreens.
6. Determine whether an answer is correct.
7. Display green or red building overlays.
8. Track correct and incorrect answers.
9. Track elapsed time.
10. Display final results.
11. Save a personal best using localStorage.
12. Update webpage elements using jQuery.
*/


/*
SECTION 1: APPLICATION CONFIGURATION

Constants store information that should not change while
the application is running.

Using constants helps prevent accidental modification
of important configuration values.
*/


/*


The key should be restricted in Google Cloud Console to:
1. Your authorized website referrers.
2. The Maps JavaScript API.

A browser API key is visible in client-side source code.
Do not treat it as a secret.
*/
const GOOGLE_MAPS_API_KEY = "AIzaSyAdlXFoSb-biLqSdTSfWawAU5N3tkBndmY";


/*
The center coordinates determine the initial map location.
*/
const CSUN_CENTER = {
    lat: 34.2405,
    lng: -118.5290
};


/*
The zoom level determines how closely the map displays
the campus.Because map zooming is disabled, the player cannot
change this value during the game.
*/
const MAP_ZOOM = 16;


/*
This key identifies the high-score record stored
inside the browser's localStorage.
Using a unique key prevents conflicts with unrelated
web applications.
*/
const HIGH_SCORE_KEY = "csunCampusQuestBestV1";


/*
This constant controls the time between two touchscreen
taps when detecting a double-tap answer.
The value is measured in milliseconds.
*/
const DOUBLE_TAP_DELAY = 650;


/*
This distance controls how close two touchscreen taps
must be to count as selecting the same location.

The distance is measured in meters.
*/
const DOUBLE_TAP_DISTANCE = 35;


/*
SECTION 2: CSUN BUILDING DATA

The LOCATIONS array stores the five quiz questions.

Each element is a JavaScript object containing:

name:
The building name shown to the player.

grid:
The campus-map grid reference.

bounds:
A rectangle representing the accepted answer area.

Each rectangle contains:
north - Northern latitude boundary.
south - Southern latitude boundary.
east  - Eastern longitude boundary.
west  - Western longitude boundary.
*/

const LOCATIONS = [

    {
        name: "Sequoia Hall",
        grid: "E4",

        bounds: {
            north: 34.2407760643391,
            south: 34.2401527,
            east: -118.5275901,
            west: -118.5284513
        }
    },

    {
        name: "University Library",
        grid: "D4",

        bounds: {
            north: 34.24066709829097,
            south: 34.2397522,
            east: -118.52853954001681,
            west: -118.5301127
        }
    },

    {
        name: "Bayramian Hall",
        grid: "C4",

        bounds: {
            north: 34.240687292449024,
            south: 34.24023399067717,
            east: -118.5301015268887,
            west: -118.53148870561216
        }
    },

    {
        name: "Jacaranda Hall",
        grid: "E5",

        bounds: {
            north: 34.2421553,
            south: 34.24088151159067,
            east: -118.5277494,
            west: -118.52955056079492
        }
    },

    {
    name: "Manzanita Hall",
    grid: "D2",

    bounds: {
        north: 34.23787650783393,
        south: 34.23691858306036,
        east: -118.5295097,
        west: -118.53061911275431
    }
}

];


/*
SECTION 3: GAME STATE VARIABLES

These variables keep track of the current state
of the application.
Unlike constants, their values change while the
player interacts with the game.
*/


/*
Stores the Google Maps Map object after initialization.
*/
let map = null;


/*
Stores the rectangle currently displayed on the map.

We remove the previous rectangle before displaying
feedback for another question.
*/
let activeRectangle = null;


/*
Stores the list of questions for the current game.

A separate array allows the questions to be shuffled
without modifying the original LOCATIONS array.
*/
let questions = [];


/*
Stores the index of the current question.
*/
let currentQuestionIndex = 0;


/*
Stores the player's score.
*/
let correctAnswers = 0;
let incorrectAnswers = 0;


/*
Controls whether the game is currently active.

*/
let gameStarted = false;


/*
Controls whether the current question has already
been answered.
*/
let questionAnswered = false;


/*
Timer variables.

startTime:
The timestamp when the game began.

timerInterval:
The interval responsible for updating the timer.

elapsedSeconds:
The elapsed time displayed to the player.
*/
let startTime = 0;
let timerInterval = null;
let elapsedSeconds = 0;


/*
Stores information about the previous touchscreen tap.
This helps detect two taps near the same location.
*/
let previousTap = null;


/*
SECTION 4: INITIALIZE THE WEBPAGE

The jQuery ready function executes after the webpage's
HTML elements have been loaded.

We use this section to:
1. Attach button event listeners.
2. Display the saved high score.
3. Load the Google Maps JavaScript API.
*/

$(document).ready(function () {

    /*
    Attach a click event to the Start Game button.

    When clicked, the startGame function executes.
    */
    $("#startButton").on("click", startGame);


    /*
    Attach a click event to the Next Question button.
    */
    $("#nextButton").on("click", nextQuestion);


    /*
    Attach a click event to the Play Again button.
    */
    $("#playAgainButton").on("click", startGame);


    /*
    Retrieve and display the previously saved high score.
    */
    showHighScore();


    /*
    Load the Google Maps JavaScript API.
    */
    loadGoogleMaps();

});


/*
SECTION 5: LOAD GOOGLE MAPS API

The Maps JavaScript API is loaded dynamically.
*/

function loadGoogleMaps() {

    /*
    Check whether the API key has been configured.
    */
    if (
        GOOGLE_MAPS_API_KEY ===
        "REPLACE_WITH_YOUR_RESTRICTED_API_KEY"
    ) {

        $("#mapStatus").text(
            "Please add your Google Maps API key in script.js."
        );

        $("#startButton").prop("disabled", true);

        return;
    }


    /*
    Make the initialization function available
    to the Google Maps API callback.
    */
    window.initMap = initMap;


    /*
    Create a script element.

    The script loads the Maps JavaScript API
    directly from Google.
    */
    const script = document.createElement("script");


    /*
    encodeURIComponent safely encodes the API key
    for use inside a URL parameter.
    */
    script.src =
        "https://maps.googleapis.com/maps/api/js" +
        "?key=" + encodeURIComponent(GOOGLE_MAPS_API_KEY) +
        "&callback=initMap" +
        "&v=weekly";


    /*
    async allows the script to load without blocking
    the rest of the webpage.
    */
    script.async = true;


    /*
    Display an error if the API script fails to load.
    */
    script.onerror = function () {

        $("#mapStatus").text(
            "Google Maps could not load. Check your API key, " +
            "API restrictions, billing, and internet connection."
        );

        $("#startButton").prop("disabled", true);

    };


    /*
    Add the script to the webpage.

    This begins downloading the Google Maps API.
    */
    document.head.appendChild(script);

}


/*
SECTION 6: INITIALIZE GOOGLE MAPS

The Google Maps API calls this function when it loads.
We create a new Map object and configure its properties.

Note: ALL PANNING AND ZOOMING FUNCTIONALITY MUST BE DISABLED.

The following settings help accomplish this:

gestureHandling: "none"
Disables normal map gestures.

disableDoubleClickZoom: true
Prevents a double-click from zooming the map.

zoomControl: false
Hides the zoom buttons.

draggable: false
Prevents dragging the map.

scrollwheel: false
Prevents mouse-wheel zooming.

keyboardShortcuts: false
Disables keyboard-based map navigation.
*/

function initMap() {

    /*
    Create the Google Map inside the HTML element
    whose id is "map".
    */
    map = new google.maps.Map(
        document.getElementById("map"),
        {

            center: CSUN_CENTER,

            zoom: MAP_ZOOM,

            gestureHandling: "none",

            disableDoubleClickZoom: true,

            zoomControl: false,

            draggable: false,

            scrollwheel: false,

            keyboardShortcuts: false,

            streetViewControl: false,

            mapTypeControl: false,

            fullscreenControl: false,

            clickableIcons: false

        }
    );


    /*
    Listen for double-click events on the map.

    When the player double-clicks, Google Maps provides
    an event object containing the selected coordinates.
    */
    map.addListener("dblclick", function (event) {

        /*
        Ignore clicks unless a question is active.
        */
        if (!gameStarted || questionAnswered) {
            return;
        }


        /*
        Convert the selected map position into
        latitude and longitude coordinates.
        */
        const selectedPosition = event.latLng;


        /*
        Submit the selected location as the answer.
        */
        submitAnswer(selectedPosition);

    });


    /*
    On touchscreens, Google Maps click events can
    be used as an alternative to desktop double-clicking.
    Two nearby taps within the allowed time interval
    will submit an answer.
    */
    map.addListener("click", function (event) {

        handleTouchAnswer(event.latLng);

    });


    /*
    Update the map status after initialization.
    */
    $("#mapStatus").text(
        "Map ready! Press Start Game to begin."
    );

}


/*
SECTION 7: START OR RESTART THE GAME

This function prepares a new five-question game.
It performs the following tasks:
1. Checks whether Google Maps is ready.
2. Resets the score.
3. Resets the timer.
4. Resets the question index.
5. Clears previous feedback.
6. Clears the answer history.
7. Removes previous map rectangles.
8. Shuffles the questions.
9. Displays the first question.
10. Starts the timer.
*/

function startGame() {

    /*
    Prevent the game from starting before the
    Google Map has initialized.
    */
    if (map === null) {

        $("#feedback").text(
            "Please wait for Google Maps to finish loading."
        );

        return;
    }


    /*
    Stop any timer left over from a previous game.
    */
    stopTimer();


    /*
    Reset the game state.
    */
    currentQuestionIndex = 0;

    correctAnswers = 0;

    incorrectAnswers = 0;

    elapsedSeconds = 0;

    gameStarted = true;

    questionAnswered = false;

    previousTap = null;


    /*
    Create a new shuffled copy of the questions.
    */
    questions = shuffleQuestions(LOCATIONS);


    /*
    Reset the scoreboard using jQuery.

    The .text() method changes the text content
    of the selected HTML element.
    */
    $("#correctCount").text("0");

    $("#incorrectCount").text("0");

    $("#timer").text("00:00");


    /*
    Remove previous answer history.
    */
    $("#answerHistory").empty();


    /*
    Reset the feedback message and its CSS classes.
    */
    $("#feedback")
        .removeClass(
            "feedback-correct feedback-incorrect " +
            "animate-correct animate-incorrect"
        )
        .text("Find the building and double-click its location!");


    /*
    Hide the final results modal.
    */
    $("#resultsModal").prop("hidden", true);


    /*
    Disable the Next Question button until the
    player submits an answer.
    */
    $("#nextButton").prop("disabled", true);


    /*
    Remove any rectangle from the previous game.
    */
    clearRectangle();


    /*
    Change the Start Game button text.
    */
    $("#startButton").text("🔄 Restart Game");


    /*
    Display the first question.
    */
    updateQuestion();


    /*
    Begin tracking elapsed time.
    */
    startTimer();


    /*
    Update map instructions.
    */
    $("#mapStatus").text(
        "Double-click the building shown in the question."
    );

}


/*
SECTION 8: SHUFFLE QUESTIONS

This function randomizes the order of the five locations.

It uses the Fisher-Yates shuffle algorithm.
*/

function shuffleQuestions(originalQuestions) {

    /*
    Create a shallow copy of the original array.
    */
    const shuffled = [...originalQuestions];


    /*
    Work backward through the array.

    At each position, select a random earlier position
    and swap the two elements.
    */
    for (let i = shuffled.length - 1; i > 0; i--) {

        const randomIndex =
            Math.floor(Math.random() * (i + 1));


        /*
        Swap the current element with the randomly
        selected element.
        */
        [shuffled[i], shuffled[randomIndex]] =
            [shuffled[randomIndex], shuffled[i]];

    }


    /*
    Return the randomized array.
    */
    return shuffled;

}


/*
SECTION 9: DISPLAY THE CURRENT QUESTION

This function retrieves the current location object
and displays its building name.

The question index begins at zero, so we add one
when displaying the question number to the player.
*/

function updateQuestion() {

    /*
    Retrieve the current location object.
    */
    const location = questions[currentQuestionIndex];


    /*
    Display the question number.
    */
    $("#questionCounter").text(
        "Question " +
        (currentQuestionIndex + 1) +
        " of " +
        questions.length
    );


    /*
    Display the building name and campus grid.
    */
    $("#questionText").text(
        location.name + " (" + location.grid + ")"
    );


    /*
    Reset the answer state for the new question.
    */
    questionAnswered = false;

    previousTap = null;


    /*
    Remove the previous building highlight.
    */
    clearRectangle();


    /*
    Disable the Next Question button until
    another answer is submitted.
    */
    $("#nextButton").prop("disabled", true);


    /*
    Reset feedback appearance.
    */
    $("#feedback")
        .removeClass(
            "feedback-correct feedback-incorrect " +
            "animate-correct animate-incorrect"
        )
        .text("Double-click where you think this building is!");

}


/*
SECTION 10: TOUCHSCREEN ANSWER HANDLING

This function allows a player to tap the same
location twice within a short period.
How it works:
1. Store the first tap's position and timestamp.
2. Wait for another tap.
3. Compare the time between the taps.
4. Compare the distance between the positions.
5. Submit the answer if both conditions are satisfied.

The map itself remains non-draggable and non-zoomable.
*/

function handleTouchAnswer(position) {

    /*
    Only use this alternative when the device reports
    a coarse pointer, which commonly indicates touch.
    */
    if (!window.matchMedia("(pointer: coarse)").matches) {
        return;
    }


    /*
    Ignore taps when no question is active.
    */
    if (!gameStarted || questionAnswered) {
        return;
    }


    /*
    Record the current time.
    */
    const currentTime = Date.now();


    /*
    If there was a previous tap, compare it
    with the current tap.
    */
    if (previousTap !== null) {

        const timeDifference =
            currentTime - previousTap.time;


        /*
        We calculate an approximate distance using
        latitude and longitude differences.
        The result is sufficient for determining whether
        the player tapped approximately the same place.
        */
        const latitudeDifference =
            position.lat() - previousTap.position.lat();

        const longitudeDifference =
            position.lng() - previousTap.position.lng();


        /*
        Convert the differences into approximate meters.
        One degree of latitude is approximately 111,320
        meters.
        Longitude distance depends on latitude, so we
        multiply by the cosine of the campus latitude.
        */
        const latitudeMeters =
            latitudeDifference * 111320;

        const longitudeMeters =
            longitudeDifference *
            111320 *
            Math.cos(CSUN_CENTER.lat * Math.PI / 180);


        /*
        Calculate straight-line distance.
        */
        const distance = Math.sqrt(
            latitudeMeters ** 2 +
            longitudeMeters ** 2
        );


        /*
        If the taps are close enough in both time
        and distance, submit the answer.
        */
        if (
            timeDifference <= DOUBLE_TAP_DELAY &&
            distance <= DOUBLE_TAP_DISTANCE
        ) {

            previousTap = null;

            submitAnswer(position);

            return;
        }

    }


    /*
    Store this tap so it can be compared with
    the next tap.
    */
    previousTap = {
        position: position,
        time: currentTime
    };


    /*
    Provide instructions after the first tap.
    */
    $("#mapStatus").text(
        "Tap the same location again to confirm your answer."
    );

}


/*
SECTION 11: CHECK WHETHER A LOCATION IS CORRECT

This function determines whether the selected coordinates
fall inside the accepted building rectangle.

It compares the latitude and longitude against
the boundaries stored in the location object.

A correct answer must satisfy all four conditions:

latitude <= north
latitude >= south
longitude <= east
longitude >= west

If all conditions are true, the answer is correct.
*/

function isInsideBounds(position, bounds) {

    /*
    Extract latitude and longitude from the
    Google Maps LatLng object.
    */
    const latitude = position.lat();

    const longitude = position.lng();


    /*
    Return true only if the selected point
    falls inside the building rectangle.
    */
    return (
        latitude <= bounds.north &&
        latitude >= bounds.south &&
        longitude <= bounds.east &&
        longitude >= bounds.west
    );

}


/*
SECTION 12: SUBMIT AN ANSWER

This function contains the main quiz logic.
It performs the following tasks:
1. Prevents duplicate answers.
2. Retrieves the current location.
3. Checks the selected coordinates.
4. Updates the score.
5. Displays feedback.
6. Highlights the correct building area.
7. Adds the result to answer history.
8. Enables the Next Question button.

Correct:
Green rectangle and green feedback.

Incorrect:
Red rectangle and red feedback.

The red rectangle shows the correct location,
not the location where the player clicked.
*/

function submitAnswer(selectedPosition) {

    /*
    Do not accept answers when the game is inactive
    or the current question has already been answered.
    */
    if (!gameStarted || questionAnswered) {
        return;
    }


    /*
    Mark the current question as answered immediately.

    This prevents rapid repeated clicks from
    increasing the score more than once.
    */
    questionAnswered = true;

    previousTap = null;


    /*
    Retrieve the current building object.
    */
    const location = questions[currentQuestionIndex];


    /*
    Determine whether the selected point is inside
    the correct building's accepted area.
    */
    const isCorrect = isInsideBounds(
        selectedPosition,
        location.bounds
    );


    /*
    Update the game based on the result.
    */
    if (isCorrect) {

        /*
        Increase the correct-answer count.
        */
        correctAnswers++;


        /*
        Update the HTML scoreboard.
        */
        $("#correctCount").text(correctAnswers);


        /*
        Display green feedback.
        */
        showFeedback(
            "✅ Correct! You found " + location.name + "!",
            true
        );


        /*
        Highlight the correct location in green.
        */
        showRectangle(location.bounds, true);


        /*
        Add the result to answer history.
        */
        addAnswerHistory(location.name, true);

    } else {

        /*
        Increase the incorrect-answer count.
        */
        incorrectAnswers++;


        /*
        Update the HTML scoreboard.
        */
        $("#incorrectCount").text(incorrectAnswers);


        /*
        Display red feedback.
        */
        showFeedback(
            "❌ Incorrect! The correct location is " +
            location.name + ".",
            false
        );


        /*
        Highlight the correct building area in red.
        */
        showRectangle(location.bounds, false);


        /*
        Add the result to answer history.
        */
        addAnswerHistory(location.name, false);

    }


    /*
    Enable the Next Question button.

    The player must click this button before
    moving to the next question.
    */
    $("#nextButton").prop("disabled", false);

/*
If the player has answered the fifth and final question,
record the completion time immediately.
*/
if (currentQuestionIndex === questions.length - 1) {

    elapsedSeconds = Math.floor(
        (Date.now() - startTime) / 1000
    );

    stopTimer();

    $("#timer").text(formatTime(elapsedSeconds));

    $("#nextButton").text("See Final Results 🎉");

} else {

    $("#nextButton").text("Next Question →");

}

    /*
    Update map instructions.
    */
    $("#mapStatus").text(
        "Answer recorded! Continue when you are ready."
    );

}


/*
SECTION 13: DISPLAY ANSWER FEEDBACK

This function changes the appearance of the feedback box.
It demonstrates:
- jQuery selectors.
- DOM text manipulation.
- Adding CSS classes.
- Removing CSS classes.
- Triggering CSS animations.

Using one reusable function avoids repeating
the same styling code in multiple places.
*/

function showFeedback(message, isCorrect) {

    /*
    Select the feedback element.
    */
    const feedback = $("#feedback");


    /*
    Remove any classes left over from
    the previous question.
    */
    feedback.removeClass(
        "feedback-correct feedback-incorrect " +
        "animate-correct animate-incorrect"
    );


    /*
    Update the feedback text.
    */
    feedback.text(message);


    /*
    Restart the animation by forcing the browser
    to recalculate the element's layout.
    */
    void feedback[0].offsetWidth;


    /*
    Apply the appropriate feedback class.
    */
    if (isCorrect) {

        feedback.addClass(
            "feedback-correct animate-correct"
        );

    } else {

        feedback.addClass(
            "feedback-incorrect animate-incorrect"
        );

    }

}


/*
SECTION 14: HIGHLIGHT THE CORRECT BUILDING

This function creates a Google Maps Rectangle object.

The rectangle is placed over the correct building area.

Correct answer:
Green fill and green border.

Incorrect answer:
Red fill and red border.
*/

function showRectangle(bounds, isCorrect) {

    /*
    Remove any previous rectangle.
    */
    clearRectangle();


    /*
    Select the color based on the answer.
    */
    const color = isCorrect
        ? "#23834c"
        : "#bd2f3b";


    /*
    Create the rectangle using the Google Maps API.
    */
    activeRectangle = new google.maps.Rectangle({

        map: map,

        bounds: bounds,

        strokeColor: color,

        strokeOpacity: 1,

        strokeWeight: 3,

        fillColor: color,

        fillOpacity: 0.38,

        clickable: false

    });

}


/*
SECTION 15: REMOVE PREVIOUS RECTANGLE

Google Maps overlays remain visible until removed.

Calling setMap(null) removes the rectangle from the map.

We also reset the variable so JavaScript knows
there is no active rectangle.
*/

function clearRectangle() {

    if (activeRectangle !== null) {

        activeRectangle.setMap(null);

        activeRectangle = null;

    }

}


/*
SECTION 16: ADD ANSWER HISTORY

This function creates a new list item after
every submitted answer.

The history is displayed in the HTML element
with id="answerHistory".

This is another example of DOM manipulation
using jQuery.
*/

function addAnswerHistory(locationName, isCorrect) {

    /*
    Create a new list item.
    */
    const listItem = $("<li>");


    /*
    Set the text and class based on the result.
    */
    if (isCorrect) {

        listItem
            .text("✅ " + locationName + " - Correct")
            .addClass("history-correct");

    } else {

        listItem
            .text("❌ " + locationName + " - Incorrect")
            .addClass("history-incorrect");

    }


    /*
    Add the list item to the history list.
    */
    $("#answerHistory").append(listItem);

}


/*
SECTION 17: MOVE TO THE NEXT QUESTION

This function executes when the player clicks
the Next Question button.

If questions remain:
Move to the next question.

If all five questions have been answered:
Finish the game and display the final results.
*/

function nextQuestion() {

    /*
    Prevent advancing before an answer is submitted.
    */
    if (!gameStarted || !questionAnswered) {
        return;
    }


    /*
    Check whether the current question is the last one.
    */
    if (currentQuestionIndex === questions.length - 1) {

        finishGame();

        return;

    }


    /*
    Increase the question index.
    */
    currentQuestionIndex++;


    /*
    Display the next question.
    */
    updateQuestion();

}


/*
SECTION 18: TIMER FUNCTIONALITY

Records how long the player takes to complete
the five-question quiz.

The timer uses Date.now() to calculate elapsed time.
*/

function startTimer() {

    /*
    Record the starting timestamp.
    */
    startTime = Date.now();


    /*
    Update the timer approximately every 250 milliseconds.
    */
    timerInterval = setInterval(function () {

        elapsedSeconds = Math.floor(
            (Date.now() - startTime) / 1000
        );


        /*
        Update the timer displayed on the webpage.
        */
        $("#timer").text(
            formatTime(elapsedSeconds)
        );

    }, 250);

}


/*
Stop the active timer.

This is called when:
- A new game starts.
- The current game finishes.
*/

function stopTimer() {

    if (timerInterval !== null) {

        clearInterval(timerInterval);

        timerInterval = null;

    }

}


/*
SECTION 19: FORMAT ELAPSED TIME

This function converts seconds into MM:SS format.

Example:
75 seconds becomes 01:15.

Math.floor determines the number of complete minutes.

The remainder operator (%) determines the remaining
seconds after full minutes are removed.

padStart ensures each number uses at least two digits.
*/

function formatTime(totalSeconds) {

    const minutes = Math.floor(totalSeconds / 60);

    const seconds = totalSeconds % 60;


    const formattedMinutes =
        String(minutes).padStart(2, "0");


    const formattedSeconds =
        String(seconds).padStart(2, "0");


    return formattedMinutes + ":" + formattedSeconds;

}


/*
SECTION 20: FINISH THE GAME

This function runs after all five questions
have been answered.
It performs the following tasks:
1. Stops the timer.
2. Calculates the final elapsed time.
3. Disables further map answers.
4. Saves the player's personal best.
5. Displays the final score.
6. Opens the results modal.
*/

function finishGame() {

    /*
    Calculate the final time before stopping the timer.
    */
    elapsedSeconds = Math.floor(
        (Date.now() - startTime) / 1000
    );


    /*
    Stop the timer.
    */
    stopTimer();


    /*
    Update the final timer display.
    */
    $("#timer").text(
        formatTime(elapsedSeconds)
    );


    /*
    Mark the game as inactive.
    */
    gameStarted = false;


    /*
    Save the score if it is a new personal best.
    */
    saveHighScore(
        correctAnswers,
        elapsedSeconds
    );


    /*
    Display the final score.
    */
    $("#finalScore").text(
        "Final Score: " +
        correctAnswers +
        " / " +
        questions.length +
        " correct (" +
        incorrectAnswers +
        " incorrect)"
    );


    /*
    Display the completion time.
    */
    $("#finalTime").text(
        "Completion Time: " +
        formatTime(elapsedSeconds)
    );


    /*
    Choose a final message based on performance.
    */
    let finalMessage = "";

    if (correctAnswers === questions.length) {

        finalMessage =
            "🌟 Perfect score! You're a CSUN campus expert!";

    } else if (correctAnswers >= 3) {

        finalMessage =
            "Great job! You know your way around campus!";

    } else {

        finalMessage =
            "Keep exploring! Try again to improve your score!";

    }


    /*
    Display the final message.
    */
    $("#resultsMessage").text(finalMessage);


    /*
    Open the results modal.

    Removing the hidden attribute makes the
    modal visible.
    */
    $("#resultsModal").prop("hidden", false);


    /*
    Move keyboard focus into the results dialog.
    */
    $("#playAgainButton").trigger("focus");


    /*
    Disable the Next Question button.
    */
    $("#nextButton").prop("disabled", true);


    /*
    Update map instructions.
    */
    $("#mapStatus").text(
        "Quiz complete! Start a new game to play again."
    );

}


/*
SECTION 21: READ HIGH SCORE FROM LOCALSTORAGE

localStorage is a browser feature that allows a webpage
to store data between visits.

Unlike normal JavaScript variables, localStorage data
can remain available after refreshing the webpage.

The saved high score contains:
- score: Number of correct answers.
- time: Completion time in seconds.

localStorage stores strings, so JSON.parse converts
the saved JSON string back into a JavaScript object.

A try/catch block handles unavailable storage
or invalid saved data.
*/

function readHighScore() {

    try {

        /*
        Retrieve the stored JSON string.
        */
        const savedData =
            localStorage.getItem(HIGH_SCORE_KEY);


        /*
        If no high score exists, return null.
        */
        if (savedData === null) {

            return null;

        }


        /*
        Convert the JSON string into an object.
        */
        const best = JSON.parse(savedData);


        /*
        Validate the stored values.

        This prevents corrupted data from causing
        incorrect results or display errors.
        */
        if (
            !best ||
            !Number.isInteger(best.score) ||
            !Number.isInteger(best.time) ||
            best.score < 0 ||
            best.score > LOCATIONS.length ||
            best.time < 0
        ) {

            return null;

        }


        /*
        Return the valid high-score object.
        */
        return best;

    } catch (error) {

        /*
        Storage may be blocked by browser settings.

        Return null so the game can continue
        without a saved high score.
        */
        console.warn(
            "Unable to read high score:",
            error
        );

        return null;

    }

}


/*
SECTION 22: SAVE HIGH SCORE

This function compares the current result against
the previous personal best.

Ranking rules:

1. A higher score is always better.
2. If the scores are equal, the faster time wins.

Examples:
5 correct in 90 seconds
is better than
4 correct in 40 seconds.

5 correct in 70 seconds
is better than
5 correct in 90 seconds.

This creates an incentive to improve both
accuracy and completion time.
*/

function saveHighScore(score, time) {

    /*
    Retrieve the previous personal best.
    */
    const previousBest = readHighScore();


    /*
    Determine whether the current result is better.
    */
    const isNewBest =

        previousBest === null ||

        score > previousBest.score ||

        (
            score === previousBest.score &&
            time < previousBest.time
        );


    /*
    Only save the result if it improves the
    previous personal best.
    */
    if (isNewBest) {

        /*
        Create a JavaScript object containing
        the current result.
        */
        const newBest = {

            score: score,

            time: time

        };


        /*
        Convert the object into a JSON string.

        localStorage can store strings but not
        JavaScript objects directly.
        */
        try {

            localStorage.setItem(
                HIGH_SCORE_KEY,
                JSON.stringify(newBest)
            );

        } catch (error) {

            console.warn(
                "Unable to save high score:",
                error
            );

        }

    }


    /*
    Refresh the high-score display.
    */
    showHighScore();

}


/*
SECTION 23: DISPLAY HIGH SCORE

This function retrieves the saved personal best
and displays it inside the HTML high-score box.

If no result has been saved, a default message
is displayed instead.
*/

function showHighScore() {

    /*
    Retrieve the saved result.
    */
    const best = readHighScore();


    /*
    Display a default message if no score exists.
    */
    if (best === null) {

        $("#highScore").text(
            "No high score yet. Complete a game to set one!"
        );

        return;

    }


    /*
    Display the saved score and completion time.
    */
    $("#highScore").text(
        best.score +
        " / " +
        LOCATIONS.length +
        " correct • " +
        formatTime(best.time)
    );

}

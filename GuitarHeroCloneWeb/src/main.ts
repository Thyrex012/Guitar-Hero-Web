/**
 * Inside this file you will use the classes and functions from rx.js
 * to add visuals to the svg element in index.html, animate them, and make them interactive.
 *
 * Study and complete the tasks in observable exercises first to get ideas.
 *
 * Course Notes showing Asteroids in FRP: https://tgdwyer.github.io/asteroids/
 *
 * You will be marked on your functional programming style
 * as well as the functionality that you implement.
 *
 * Document your code!
 */

import "./style.css";

import { from, fromEvent, interval, merge, timer } from "rxjs";
import { map, filter, scan, mergeMap, reduce } from "rxjs/operators";
import * as Tone from "tone";
import { SampleLibrary } from "./tonejs-instruments";
import {
    Key,
    State,
    NoteContents,
    Circle,
    VIEWPORT,
    Constants,
    NOTE,
    GREENCIRCLE,
    REDCIRCLE,
    BLUECIRCLE,
    YELLOWCIRCLE,
    INITIALSTATE,
} from "./typeandconstants";
import {
    createSvgElement,
    show,
    hide,
    getColorFromPitch,
    parseLineToNoteContents,
    buttonPressedToGainPoints,
    tick,
    addCircle,
} from "./utility";

/**
 * This is the function called on page load. Your main game loop
 * should be called here.
 */
export function main(
    csvContents: string,
    samples: { [key: string]: Tone.Sampler },
) {
    // Canvas elements
    const svg = document.querySelector("#svgCanvas") as SVGGraphicsElement &
        HTMLElement;
    const preview = document.querySelector(
        "#svgPreview",
    ) as SVGGraphicsElement & HTMLElement;
    const gameover = document.querySelector("#gameOver") as SVGGraphicsElement &
        HTMLElement;
    const container = document.querySelector("#main") as HTMLElement;

    svg.setAttribute("height", `${VIEWPORT.CANVAS_HEIGHT}`);
    svg.setAttribute("width", `${VIEWPORT.CANVAS_WIDTH}`);

    // Text fields
    const multiplier = document.querySelector("#multiplierText") as HTMLElement;
    const scoreText = document.querySelector("#scoreText") as HTMLElement;
    const missesText = document.querySelector("#misses") as HTMLElement;
    const highScoreText = document.querySelector(
        "#highScoreText",
    ) as HTMLElement;

    /** User input */

    const key$ = fromEvent<KeyboardEvent>(document, "keydown");

    const fromKey = (keyCode: Key) =>
        key$.pipe(filter(({ code }) => code === keyCode));

    const greenKeyPress$ = fromKey("KeyJ").pipe(
        map(() => (state: State) => {
            return buttonPressedToGainPoints(state, GREENCIRCLE, samples);
        }),
    );

    const redKeyPress$ = fromKey("KeyK").pipe(
        map(() => (state: State) => {
            return buttonPressedToGainPoints(state, REDCIRCLE, samples);
        }),
    );

    const blueKeyPress$ = fromKey("KeyL").pipe(
        map(() => (state: State) => {
            return buttonPressedToGainPoints(state, BLUECIRCLE, samples);
        }),
    );

    const yellowKeyPress$ = fromKey("Semicolon").pipe(
        map(() => (state: State) => {
            return buttonPressedToGainPoints(state, YELLOWCIRCLE, samples);
        }),
    );

    /** Determines the rate of time steps */
    const tick$ = interval(Constants.TICK_RATE_MS);

    /**break the csv_contents apart and create noteContent array*/
    const lines = (largeString: string) => largeString.split("\n").slice(1);

    const noteObjects = lines(csvContents).map((line) =>
        parseLineToNoteContents(line),
    );

    /**Asked chatgpt to help generate circles with id's in ascending order, it suggest using reduce
     * to track the numbers, also asked it to help with syntax errors especially with the brackets
     */
    const createCircle$ = from(noteObjects).pipe(
        reduce(
            (
                //acc is an object containing the id value for the circle we're about to create with the note passed
                //from noteObjects
                acc: {
                    nextId: number;
                    circles: { circle: Circle; start: number }[];
                },
                note,
            ) => {
                const id = acc.nextId;
                const updatedNote = {
                    circle: {
                        id: id,
                        r: NOTE.RADIUS,
                        cx: (note.pitch % 4) * 20 + 20, // used AI to determine the formula to get the 20%. 40%, 60 and 80%
                        cy: 0,
                        note: note, // note is of type NoteContents
                        style: `fill: ${getColorFromPitch(note.pitch)}`, // Apply color
                        class: "bruh",
                    },
                    start: note.start, // Start time
                };
                return {
                    nextId: id + 1,
                    circles: [...acc.circles, updatedNote],
                };
            },
            {
                // Initial accumulator value
                nextId: Constants.circleStartingId,
                circles: [] as { circle: Circle; start: number }[],
            },
        ),
        // Flatten the accumulated circles to emit them one by one
        mergeMap((acc) => from(acc.circles)),
        mergeMap(({ circle, start }) =>
            timer(start * 1000).pipe(
                map(() => circle), // Emit circle after delay
            ),
        ),
    );

    /**function used to play a note */
    const playNote = (note: NoteContents) => {
        if (samples[note.instrument_name]) {
            samples[note.instrument_name].triggerAttackRelease(
                Tone.Frequency(note.pitch, "midi").toNote(),
                note.end - note.start,
                undefined,
                note.velocity,
            );
        }
    };

    // every tick within the game the tick function is called, pass
    const moveCircleAndRemove$ = tick$.pipe(
        map(() => (s: State) => tick(s, noteObjects.length)),
    );

    /**used to merge all the observables together and each observable will output a state within the game */
    const inGameActions$ = merge(
        createCircle$.pipe(map((circle) => (s: State) => addCircle(s, circle))),
        moveCircleAndRemove$,
        greenKeyPress$,
        blueKeyPress$,
        yellowKeyPress$,
        redKeyPress$,
    );

    /**The entire game starts out with the INITIALSTATE,
     * afterwards one of the observables is applied onto the state
     * return a new state
     */
    const state$ = inGameActions$.pipe(
        scan((state, update) => update(state), INITIALSTATE),
    );

    /**
     * Renders the current state to the canvas.
     * In MVC terms, this updates the View using the Model.
     * The code in render is done by chatgpt
     * @param s Current state
     */
    const render = (s: State) => {
        const currentCircleIds = s.arrayOfCircles
            .filter((circle) => circle.note.user_played)
            .map((circle) => circle.id);

        // Remove any circles from the SVG that are no longer in the current state, done by chatgpt
        svg.querySelectorAll("circle.bruh").forEach((circle) => {
            const id = parseInt(circle.id.replace("circle-", ""), 10);
            if (!currentCircleIds.includes(id)) {
                svg.removeChild(circle);
            }
        });

        // Play notes for circles in the arrayOfFalseCircles
        s.arrayOfFalseCircles.forEach((circle) => playNote(circle.note));

        // Update or create circles in the SVG based on the current state done by chatgpt
        s.arrayOfCircles
            .filter((circle) => circle.note.user_played)
            .forEach((circle) => {
                const existingCircle = svg.querySelector<SVGElement>(
                    `#circle-${circle.id}`,
                );

                const updatedCircle =
                    existingCircle ||
                    createSvgElement(svg.namespaceURI, "circle", {
                        id: `circle-${circle.id}`,
                        r: `${circle.r}`,
                        cx: `${circle.cx}%`,
                        cy: `${circle.cy}%`,
                        style: `${circle.style}`,
                        class: circle.class,
                    });

                updatedCircle.setAttribute("cy", `${circle.cy}`);

                if (!existingCircle) {
                    svg.appendChild(updatedCircle);
                }
            });

        // Update the score and misses text
        scoreText.textContent = `${s.gamePoints}`;
        missesText.textContent = `${s.numberOfMissedNotes}`;

        // Show or hide the gameover screen based on the game state
        s.gameEnd ? show(gameover) : hide(gameover);
    };

    const subscribe$ = state$.subscribe((s: State) => {
        render(s);
    });
}

// The following simply runs your main function on window load.  Make sure to leave it in place.
// You should not need to change this, beware if you are.
if (typeof window !== "undefined") {
    // Load in the instruments and then start your game!
    const samples = SampleLibrary.load({
        instruments: [
            "bass-electric",
            "violin",
            "piano",
            "trumpet",
            "saxophone",
            "trombone",
            "flute",
        ], // SampleLibrary.list,
        baseUrl: "samples/",
    });

    const startGame = (contents: string) => {
        document.body.addEventListener(
            "mousedown",
            function () {
                main(contents, samples);
            },
            { once: true },
        );
    };

    const { protocol, hostname, port } = new URL(import.meta.url);
    const baseUrl = `${protocol}//${hostname}${port ? `:${port}` : ""}`;

    Tone.ToneAudioBuffer.loaded().then(() => {
        for (const instrument in samples) {
            samples[instrument].toDestination();
            samples[instrument].release = 0.5;
        }

        fetch(`${baseUrl}/assets/${Constants.SONG_NAME}.csv`)
            .then((response) => response.text())
            .then((text) => startGame(text))
            .catch((error) =>
                console.error("Error fetching the CSV file:", error),
            );
    });
}

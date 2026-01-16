import { Constants } from "./typeandconstants";
import { State, NoteContents, Circle } from "./typeandconstants";
import * as Tone from "tone";

/** Utility functions */

/**
 * Displays a SVG element on the canvas. Brings to foreground.
 * @param elem SVG element to display
 */
export const show = (elem: SVGGraphicsElement) => {
    elem.setAttribute("visibility", "visible");
    elem.parentNode!.appendChild(elem);
};

/**
 * Hides a SVG element on the canvas.
 * @param elem SVG element to hide
 */
export const hide = (elem: SVGGraphicsElement) =>
    elem.setAttribute("visibility", "hidden");

/**
 * Creates an SVG element with the given properties.
 *
 * See https://developer.mozilla.org/en-US/docs/Web/SVG/Element for valid
 * element names and properties.
 *
 * @param namespace Namespace of the SVG element
 * @param name SVGElement name
 * @param props Properties to set on the SVG element
 * @returns SVG element
 */
export const createSvgElement = (
    namespace: string | null,
    name: string,
    props: Record<string, string> = {},
) => {
    const elem = document.createElementNS(namespace, name) as SVGElement;
    Object.entries(props).forEach(([k, v]) => elem.setAttribute(k, v));
    return elem;
};

/**used to move a circle along the y axis */
function move(currentCy: number, speed: number): number {
    return currentCy + speed;
}

/**used to parse lines to create an array of note contents */
export function parseLineToNoteContents(line: string): NoteContents {
    const [user_played, instrument_name, velocity, pitch, start, end] =
        line.split(",");

    return {
        user_played: user_played === "True",
        instrument_name: instrument_name,
        velocity: parseFloat(velocity) / 127,
        pitch: parseInt(pitch, 10),
        start: parseFloat(start),
        end: parseFloat(end),
    };
}

/**
 * used to determine the colour based off the pitch
 * @param pitch the notes pitch
 * @returns
 */
export function getColorFromPitch(pitch: number): string {
    switch (pitch % 4) {
        case 0:
            return "green";
        case 1:
            return "red";
        case 2:
            return "blue";
        default:
            return "yellow";
    }
}

export function shouldRemoveCircle(circle: Circle): boolean {
    return `${circle.cy}` === "355";
}

function sameColourCheck(circ: Circle, mainCircle: Circle): boolean {
    return circ.style === mainCircle.style;
}

/**used to lower and increasee the precision that is needed, the smaller the range the higher the precision */
function cyWithinRangeOfClick(circ: Circle): Boolean {
    return circ.cy >= 340 && circ.cy <= 354;
}

/**this function is called to play a note
 * @param note contains the contents of a note
 * @param samples contains am array of key strings with values of type Tone.sampler
 */
export const playTheNote = (
    note: NoteContents,
    samples: { [key: string]: Tone.Sampler },
) => {
    if (samples[note.instrument_name]) {
        samples[note.instrument_name].triggerAttackRelease(
            Tone.Frequency(note.pitch, "midi").toNote(),
            note.end - note.start,
            undefined,
            note.velocity,
        );
    }
};

/**
 * Plays a random note from the available notes.
 * @param notes - An array of NoteContents objects to choose from.
 * @param samples contains am array of key strings with values of type Tone.sampler
 */
export const playRandomNote = (
    s: State,
    samples: { [key: string]: Tone.Sampler },
) => {
    if (s.arrayOfCircles.length === 0) {
        return;
    } else {
        const randomCircleIndex = Math.floor(
            Math.random() * s.arrayOfCircles.length,
        );
        const randomCircle = s.arrayOfCircles[randomCircleIndex];
        playTheNote(randomCircle.note, samples);
    }
};

// Function used to add the circle into the array
export const addCircle = (s: State, circle: Circle): State => {
    return {
        ...s,
        arrayOfCircles: [...s.arrayOfCircles, circle],
    };
};

/**this function is used to move the circle in a given state and updates it */
export const moveCircle = (state: State): State => {
    // Create a new array with updated 'cy' values
    const updatedCircles = state.arrayOfCircles.map((circle) => ({
        ...circle,
        cy: move(circle.cy, Constants.SPEED),
    }));

    // Return a new state object with the updated array of circles
    return {
        ...state,
        arrayOfCircles: updatedCircles,
    };
};

/**In the event of a key press the function will filter out circles that is tied to the specified
 * colour and these circles must be within the set range to be removed as well. The removed circles
 * will also increment points within the state. By the end a new state is returned. Chatgpt
 * helped with syntax errors and it also provided suggestions to how I increment both
 * totalNotesPlayed and newPoints
 */
export function buttonPressedToGainPoints(
    s: State,
    circle: Circle,
    samples: { [key: string]: Tone.Sampler },
): State {
    // Filter and map valid circles
    const validCircles = s.arrayOfCircles.filter(
        (circ) =>
            sameColourCheck(circ, circle) &&
            cyWithinRangeOfClick(circ) &&
            circ.note.user_played,
    );

    // Play notes or a random note based on the presence of valid circles
    if (validCircles.length > 0) {
        validCircles.forEach((circ) => playTheNote(circ.note, samples));
    } else {
        playRandomNote(s, samples);
    }

    // Update totalNotesPlayed and newPoints, chatgpt suggest to increment this by the validCircle's length
    const totalNotesPlayed = s.totalNotesPlayed + validCircles.length;
    const newPoints = s.gamePoints + validCircles.length;

    //the arrayOfCircle's now only contains circles that have valid circles removed
    const newArray = s.arrayOfCircles.filter(
        (circ) =>
            !(
                sameColourCheck(circ, circle) &&
                cyWithinRangeOfClick(circ) &&
                circ.note.user_played
            ),
    );

    return {
        ...s,
        arrayOfCircles: newArray,
        totalNotesPlayed: totalNotesPlayed,
        gamePoints: newPoints,
    };
}

/**used chatgpt to help with syntax errors and it also sugggest using reduce to get
 * the 4 constant variables below.
 */
export const tick = (s: State, totalNotes: number): State => {
    /**all the circles within the state is moved by 1 cy position */
    const circleMoveState = moveCircle(s);

    /**updatedCircles will only contains circles that shouldnt be removed from the array
     * missedNotes is a number that will increment due to the player not clicking in time
     * totalNotesPlayed keeps tracks of all the notes that has been process in the game so far
     * botNotes are notes that should be removed from the game and will be played in render
     */
    const { updatedCircles, missedNotes, totalNotesPlayed, botNotes } =
        circleMoveState.arrayOfCircles.reduce(
            (acc, circle) => {
                if (shouldRemoveCircle(circle)) {
                    if (circle.note.user_played) {
                        acc.missedNotes += 1; // Increment missed notes in the accumulator
                        acc.totalNotesPlayed += 1; // Increment total notes played
                    } else {
                        acc.botNotes = [...acc.botNotes, circle];
                        acc.totalNotesPlayed += 1; // Increment total notes played
                    }
                } else {
                    acc.updatedCircles = [...acc.updatedCircles, circle]; // Keep the circle in the updated array
                }
                return acc;
            },
            {
                //Initial values of these constants
                updatedCircles: [] as ReadonlyArray<Circle>,
                missedNotes: 0,
                totalNotesPlayed: s.totalNotesPlayed,
                botNotes: [] as ReadonlyArray<Circle>,
            },
        );

    // Check if all notes have been processed and game should end
    const gameEnd = totalNotesPlayed === totalNotes;

    return {
        ...circleMoveState,
        arrayOfCircles: updatedCircles,
        numberOfMissedNotes: s.numberOfMissedNotes + missedNotes,
        totalNotesPlayed: totalNotesPlayed, // Update totalNotesPlayed in the state
        gameEnd: gameEnd, // Set gameEnd flag
        arrayOfFalseCircles: botNotes,
    };
};

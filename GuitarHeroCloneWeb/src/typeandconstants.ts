/** User input */

export type Key = "KeyJ" | "KeyK" | "KeyL" | "Semicolon";

export type Event = "keydown" | "keyup" | "keypress";

/** State processing */

export type State = Readonly<{
    arrayOfCircles: ReadonlyArray<Circle>;
    gameEnd: boolean;
    gamePoints: number;
    numberOfMissedNotes: number;
    totalNotesPlayed: number;
    arrayOfFalseCircles: ReadonlyArray<Circle>;
}>;

export type NoteContents = Readonly<{
    user_played: boolean;
    instrument_name: string;
    velocity: number;
    pitch: number;
    start: number;
    end: number;
}>;

export type Circle = Readonly<{
    id: number;
    r: number;
    cx: number;
    cy: number;
    note: NoteContents;
    style: string;
    class: string;
}>;

/** Constants */

// Initialize initialState
export const INITIALSTATE: State = {
    arrayOfCircles: [],
    gameEnd: false,
    gamePoints: 0,
    numberOfMissedNotes: 0,
    totalNotesPlayed: 0,
    arrayOfFalseCircles: [],
};

export const VIEWPORT = {
    CANVAS_WIDTH: 200,
    CANVAS_HEIGHT: 400,
} as const;

export const NOTE = {
    RADIUS: 0.07 * VIEWPORT.CANVAS_WIDTH,
    TAIL_WIDTH: 10,
} as const;

export const Constants = {
    TICK_RATE_MS: 10,
    SONG_NAME: "RockinRobin",
    SPEED: 1,
    circleStartingId: 0,
} as const;

/** Circle Constants */

export const REDCIRCLE: Circle = {
    id: 0,
    r: NOTE.RADIUS,
    cx: 0,
    cy: 0,
    note: {
        user_played: true,
        instrument_name: "violin",
        pitch: 113,
        velocity: 67 / 127,
        start: 2.0,
        end: 2.1666666666666665,
    },
    style: "fill: red",
    class: "bruh",
};

export const BLUECIRCLE: Circle = {
    id: 1,
    r: NOTE.RADIUS,
    cx: 0,
    cy: 0,
    note: {
        user_played: true,
        instrument_name: "violin",
        pitch: 113,
        velocity: 67 / 127,
        start: 2.0,
        end: 2.1666666666666665,
    },
    style: "fill: blue",
    class: "bruh",
};

export const GREENCIRCLE: Circle = {
    id: 2,
    r: NOTE.RADIUS,
    cx: 0,
    cy: 0,
    note: {
        user_played: true,
        instrument_name: "violin",
        pitch: 113,
        velocity: 67 / 127,
        start: 2.0,
        end: 2.1666666666666665,
    },
    style: "fill: green",
    class: "bruh",
};

export const YELLOWCIRCLE: Circle = {
    id: 3,
    r: NOTE.RADIUS,
    cx: 0,
    cy: 0,
    note: {
        user_played: true,
        instrument_name: "violin",
        pitch: 113,
        velocity: 67 / 127,
        start: 2.0,
        end: 2.1666666666666665,
    },
    style: "fill: yellow",
    class: "shadow",
};

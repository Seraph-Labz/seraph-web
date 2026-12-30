/**
 * The explorer still runs on sample data, so production hides it.
 * Set SERAPH_EXPLORER=1 in the environment, then build, to reveal it.
 */
export const explorerOpen = () => process.env.NODE_ENV !== "production" || process.env.SERAPH_EXPLORER === "1";

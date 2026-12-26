import * as Haptics from 'expo-haptics';

/** The light tick under a finger that moves past a value. */
export const tick = () => { Haptics.selectionAsync().catch(() => {}); };
/** A soft knock when something falls into place. */
export const knock = () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft).catch(() => {}); };

export const colors = {
  // Amihan (Primary Pink/Red)
  amihan: {
    50: '#FFF7FB',
    100: '#F6D0F1',
    200: '#F0B6DF',
    300: '#E1ABDA',
    400: '#F090C6',
    500: '#EF3E78',  // Main
    600: '#D7346B',
    700: '#B31460',
    900: '#4D0034',
  },
  
  // Dalisay (Secondary Purple)
  dalisay: {
    50: '#F8F5FF',
    100: '#E3DCF9',
    200: '#C5B1E4',
    300: '#B085F6',
    400: '#A47CF2',
    500: '#8D69F6',  // Main
    600: '#6F4EF0',
    700: '#5A3BAF',
    900: '#2E1E5A',
    950: '#340839',
  },
  
  // Luna (Accent Blue)
  luna: {
    50: '#F4F8FF',
    100: '#C0D2F4',
    200: '#A0BAEE',
    300: '#81A5E9',
    400: '#6D90EA',
    500: '#5C83E9',  // Main
    600: '#3F6FE4',
    700: '#1C4EBE',
    900: '#0B2D8E',
  },
  
  // Neutral (Grays)
  neutral: {
    50: '#FAF9FB',
    100: '#F2F1F4',
    200: '#ECEBF0',
    300: '#E7E6EB',
    600: '#6A6A72',
    900: '#1A1A1A',
    white: '#FFFFFF',
    black: '#000000',
  },
  
  // Banig (website brand, Nov 2026): the same tokens as PM_Web src/styles/banig.css
  banig: {
    paper: '#FFF7FB',
    petal: '#FBEEF5',
    plum: '#340839',      // App background, same as the website's dark bands
    plumRaised: '#401745', // Cards and sheets on plum (plum + 6% white)
    mauve: '#6B4A6E',
    rosas: '#B31460',
    rosasDeep: '#8E1050',
    brand: '#EF3E78',
    weaveViolet: '#8D69F6',
    buri: '#ECD6AE',
    blush: '#F6D0F1',
    line: '#EAD7E4',
  },

  // Status colors
  success: {
    100: '#E7F6EF',
    600: '#22A574',
  },
  warning: {
    100: '#FFF6E5',
    600: '#F59E0B',
  },
  error: {
    100: '#FDE8EC',
    300: '#FF8FA8', // Error text on plum (7.8:1)
    600: '#D52C4D',
  },
} as const;

// Semantic aliases for easier use
export const semanticColors = {
  primary: colors.amihan[500],
  primaryLight: colors.amihan[100],
  primaryDark: colors.amihan[700],
  primaryText: colors.amihan[400], // Rose text on plum and cards (at least 6.6:1)
  
  secondary: colors.dalisay[500],
  secondaryLight: colors.dalisay[100],
  secondaryDark: colors.dalisay[700],
  
  accent: colors.luna[500],
  
  background: '#340839', // Banig plum
  surface: '#401745', // Banig plum raised
  text: colors.neutral.white,
  textSecondary: 'rgba(255,255,255,0.78)',
  
  success: colors.success[600],
  warning: colors.warning[600],
  error: colors.error[600],
  errorText: colors.error[300],
} as const;

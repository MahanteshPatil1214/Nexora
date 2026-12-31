import { alpha, createTheme } from '@mui/material/styles'

export const colors = {
  ink: '#1C2623',
  muted: '#5D6A64',
  paper: '#FFFFFF',
  canvas: '#F4F1EA',
  canvasDeep: '#ECE7DC',
  line: '#E2DCD0',
  lineSoft: '#EFEBE2',
  forest: '#1F5C4A',
  forestDark: '#153F33',
  forestSoft: '#E6F0EC',
  clay: '#B5653B',
  claySoft: '#F8EBE2',
  amber: '#A9681C',
  amberSoft: '#FBF1DF',
  brick: '#B53B34',
  brickSoft: '#F9E8E6',
  slateBlue: '#34647A',
  slateBlueSoft: '#E8F0F4',
  sage: '#3D7356',
  sageSoft: '#E8F2EC',
}

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: colors.forest,
      dark: colors.forestDark,
      light: '#3C7A67',
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: colors.clay,
      dark: '#8E4A28',
      light: '#D18A63',
      contrastText: '#FFFFFF',
    },
    success: { main: '#2F7250', light: colors.sageSoft, dark: '#1E5237' },
    warning: { main: colors.amber, light: colors.amberSoft, dark: '#7F4C10' },
    error: { main: colors.brick, light: colors.brickSoft, dark: '#892922' },
    info: { main: colors.slateBlue, light: colors.slateBlueSoft, dark: '#254B5C' },
    background: {
      default: colors.canvas,
      paper: colors.paper,
    },
    text: {
      primary: colors.ink,
      secondary: colors.muted,
    },
    divider: colors.line,
  },
  shape: {
    borderRadius: 10,
  },
  typography: {
    fontFamily: "'IBM Plex Sans', 'Segoe UI', system-ui, sans-serif",
    h1: {
      fontFamily: "'IBM Plex Sans', sans-serif",
      fontWeight: 600,
      fontSize: '1.75rem',
      lineHeight: 1.22,
      letterSpacing: '-0.02em',
    },
    h2: {
      fontWeight: 600,
      fontSize: '1.35rem',
      lineHeight: 1.3,
      letterSpacing: '-0.015em',
    },
    h3: {
      fontWeight: 600,
      fontSize: '1.1rem',
      lineHeight: 1.35,
    },
    h4: {
      fontWeight: 600,
      fontSize: '1rem',
    },
    h5: {
      fontWeight: 600,
      fontSize: '0.95rem',
    },
    h6: {
      fontWeight: 600,
      fontSize: '0.9rem',
    },
    subtitle1: {
      fontSize: '0.95rem',
      lineHeight: 1.5,
    },
    body1: {
      fontSize: '0.925rem',
      lineHeight: 1.55,
    },
    body2: {
      fontSize: '0.845rem',
      lineHeight: 1.5,
    },
    caption: {
      fontSize: '0.75rem',
      lineHeight: 1.4,
    },
    button: {
      textTransform: 'none',
      fontWeight: 600,
      fontSize: '0.86rem',
    },
    overline: {
      fontWeight: 600,
      fontSize: '0.68rem',
      letterSpacing: '0.09em',
      lineHeight: 1.4,
    },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: colors.canvas,
          backgroundImage:
            'radial-gradient(circle at 12% -10%, rgba(31, 92, 74, 0.08), transparent 42%), radial-gradient(circle at 92% 0%, rgba(181, 101, 59, 0.07), transparent 36%)',
          backgroundAttachment: 'fixed',
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: 8,
          paddingInline: 16,
          paddingBlock: 7,
          fontWeight: 600,
          boxShadow: 'none',
          '&:hover': { boxShadow: 'none' },
        },
        sizeSmall: {
          paddingInline: 12,
          paddingBlock: 5,
          fontSize: '0.8rem',
        },
        containedPrimary: {
          '&:hover': { backgroundColor: colors.forestDark },
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: { borderRadius: 8 },
      },
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: { backgroundImage: 'none' },
        outlined: { borderColor: colors.line },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          border: `1px solid ${colors.line}`,
          boxShadow: 'none',
          borderRadius: 10,
          backgroundImage: 'none',
        },
      },
    },
    MuiAppBar: {
      defaultProps: { elevation: 0, color: 'inherit' },
      styleOverrides: {
        root: {
          backgroundColor: 'rgba(255, 253, 249, 0.92)',
          backdropFilter: 'blur(8px)',
          borderBottom: `1px solid ${colors.line}`,
          boxShadow: 'none',
          backgroundImage: 'none',
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          borderBottom: `1px solid ${colors.lineSoft}`,
          padding: '12px 16px',
          fontSize: '0.86rem',
        },
        head: {
          backgroundColor: '#FAF8F3',
          color: colors.muted,
          fontWeight: 600,
          fontSize: '0.68rem',
          letterSpacing: '0.07em',
          textTransform: 'uppercase',
          borderBottom: `1px solid ${colors.line}`,
          whiteSpace: 'nowrap',
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          fontWeight: 600,
          fontSize: '0.73rem',
          height: 24,
          letterSpacing: '0.01em',
        },
        sizeSmall: { height: 22, fontSize: '0.7rem' },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          backgroundColor: '#FFFFFF',
          borderRadius: 8,
          fontSize: '0.875rem',
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#B9B2A3' },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
            borderWidth: 2,
            borderColor: colors.forest,
          },
        },
        notchedOutline: { borderColor: '#D5CFC2' },
      },
    },
    MuiInputLabel: {
      styleOverrides: {
        root: { fontSize: '0.875rem', color: '#46534E' },
      },
    },
    MuiFormHelperText: {
      styleOverrides: {
        root: { marginLeft: 0, marginTop: 4, fontSize: '0.74rem' },
      },
    },
    MuiTabs: {
      styleOverrides: {
        root: { minHeight: 38 },
        indicator: { height: 2, backgroundColor: colors.forest },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 600,
          fontSize: '0.84rem',
          minHeight: 38,
          paddingInline: 14,
          color: colors.muted,
          '&.Mui-selected': { color: colors.forest },
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: 12,
          border: `1px solid ${colors.line}`,
          boxShadow: '0 24px 60px rgba(20, 35, 30, 0.22)',
        },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          fontSize: '0.84rem',
          border: '1px solid transparent',
          alignItems: 'center',
        },
        standardError: {
          backgroundColor: colors.brickSoft,
          borderColor: '#EBC2BE',
          color: '#7C2620',
        },
        standardSuccess: {
          backgroundColor: colors.sageSoft,
          borderColor: '#BFD9C9',
          color: '#23573C',
        },
        standardWarning: {
          backgroundColor: colors.amberSoft,
          borderColor: '#EBD4A8',
          color: '#774A10',
        },
        standardInfo: {
          backgroundColor: colors.slateBlueSoft,
          borderColor: '#C3D8E2',
          color: '#244F61',
        },
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          backgroundColor: '#1D2B26',
          fontSize: '0.75rem',
          borderRadius: 6,
        },
      },
    },
    MuiLink: {
      styleOverrides: {
        root: { fontWeight: 600 },
      },
    },
    MuiSkeleton: {
      styleOverrides: {
        root: { backgroundColor: alpha(colors.ink, 0.07) },
      },
    },
  },
})

export default theme

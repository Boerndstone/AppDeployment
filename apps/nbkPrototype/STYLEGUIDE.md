# Neubau kompass app style guide

The app's color source of truth is `src/constants/theme.ts`. The brand palette comes from the website's `assets/frontend/scss/config/_nbk-variables.scss`; its Bootstrap configuration maps primary to `nbk-red` and secondary to `nbk-gray-700`. The financing calculator also uses the brand red for its progress indicator and selected options.

## Brand palette

| Token | Website variable | Color |
| --- | --- | --- |
| `BrandColors.red` | `$nbk-red` | `#EA5056` |
| `BrandColors.purple` | `$nbk-purple` | `#672450` |
| `BrandColors.white` | `$nbk-white` | `#FFFFFF` |
| `BrandColors.black` | `$nbk-black` | `#000000` |
| `BrandColors.gray100` | `$nbk-gray-100` | `#F2F1EE` |
| `BrandColors.gray200` | `$nbk-gray-200` | `#F7F7F7` |
| `BrandColors.gray300` | `$nbk-gray-300` | `#AAAAAA` |
| `BrandColors.gray400` | `$nbk-gray-400` | `#717171` |
| `BrandColors.gray500` | `$nbk-gray-500` | `#646464` |
| `BrandColors.gray600` | `$nbk-gray-600` | `#1C1C1C` |
| `BrandColors.gray700` | `$nbk-gray-700` | `#222222` |

## Using colors

Use semantic colors via `useTheme()` for UI so that light and dark modes both work:

```tsx
const theme = useTheme();
<View style={{ backgroundColor: theme.backgroundElement }}>
  <Text style={{ color: theme.text }}>Content</Text>
</View>
```

- `background`, `backgroundElement`: screen and raised surfaces.
- `text`, `textSecondary`: main and supporting text.
- `primary`, `onPrimary`: brand action background and its text. Use black on the brand red for readable contrast.
- `border`, `backgroundSelected`: outlines and neutral selected or inactive surfaces.

Use `BrandColors` directly for brand artwork or fixed-color elements. The light theme follows the website's white, black and warm neutrals. The dark theme is an app adaptation assembled from the same palette, not a claim that the website uses these dark-mode mappings. Check contrast when introducing a new color combination; red or light gray text on white may not be sufficiently readable.

## Other website references

The website declares Roboto, Barlow, Barlow Semi Condensed and Faustina as font families. They are not yet installed or mapped in the app. Existing app `Spacing`, `Fonts` and dimensions remain in `theme.ts`; mobile typography and spacing can be refined separately.

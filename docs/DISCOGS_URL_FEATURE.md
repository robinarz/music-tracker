# Discogs URL Transformation Feature

## Overview

When adding items from Discogs, the application automatically transforms the URL to filter marketplace listings by multiple criteria: country, currency, format, and condition. This helps you find exactly the sellers and items you're looking for.

## How It Works

### Automatic URL Transformation

When you select filters in the Add Item form, the Discogs URL is automatically converted from a release page to a filtered marketplace page.

**Example 1: Single Filter (Country)**

**Original URL** (release page):
```
https://www.discogs.com/release/8577393-Moby-Everything-Is-Wrong
```

**Transformed URL** (marketplace filtered by France):
```
https://www.discogs.com/sell/release/8577393?ships_from=France
```

**Example 2: Multiple Filters (Country + Currency + Format + Condition)**

**Original URL** (release page):
```
https://www.discogs.com/release/8577393-Moby-Everything-Is-Wrong
```

**Transformed URL** (with all filters):
```
https://www.discogs.com/sell/release/8577393?ships_from=France&currency=EUR&format=Vinyl&media_condition=Near%20Mint%20(NM%20or%20M-)
```

**Example 3: Master Release**

**Original URL** (master release):
```
https://www.discogs.com/master/12345-Pink-Floyd-Dark-Side
```

**Transformed URL** (master marketplace filtered):
```
https://www.discogs.com/sell/list?master_id=12345&ships_from=Germany&currency=EUR&format=Vinyl
```

### When URL is Transformed

The URL transformation happens in two cases:

1. **When you change any filter (country, currency, format, condition)**
   - The URL field updates in real-time
   - You'll see helper text showing all active filters

2. **When you submit the form**
   - Final transformation with all selected filters
   - Only applies to Discogs items with at least one filter active

### Supported Scenarios

✅ **Works with:**
- Release URLs: `https://www.discogs.com/release/123456`
- Release URLs with names: `https://www.discogs.com/release/123456-Artist-Album`
- Release URLs with redirects: `https://www.discogs.com/release/123456?redirected=true`
- **Master release URLs**: `https://www.discogs.com/master/123456`
- **Master URLs with names**: `https://www.discogs.com/master/123456-Artist-Album`

✅ **Supported Filters:**
- **Country** (`ships_from`) - 35+ countries supported
- **Currency** (`currency`) - EUR, USD, GBP, CHF, JPY, CAD, AUD
- **Format** (`format`) - Vinyl, CD
- **Condition** (`media_condition`) - M, NM, VG+, VG, G+, G, F, P

✅ **Preserves:**
- Release/Master ID
- All selected filters
- URL-encodes special characters properly

⚠️ **Does not transform:**
- URLs without any filters selected
- Non-Discogs URLs
- Rakuten URLs (no transformation needed)
- URLs that don't match Discogs release/master pattern

## Country Mapping

The application maps country codes (ISO 3166-1 alpha-2) to Discogs country names:

| Country Code | Discogs Name |
|--------------|--------------|
| FR | France |
| DE | Germany |
| GB | United Kingdom |
| IT | Italy |
| ES | Spain |
| NL | Netherlands |
| BE | Belgium |
| AT | Austria |
| CH | Switzerland |
| ... | (and 25+ more) |

## Visual Feedback

When filters are selected for a Discogs item, you'll see helper text below the URL field showing all active filters:

**Example with single filter:**
```
URL will be filtered by: France
```

**Example with multiple filters:**
```
URL will be filtered by: France, EUR, Vinyl, Near Mint (NM or M-)
```

This confirms which transformations will be applied when you save the item.

## Practical Example

### Scenario: Adding Moby - Everything Is Wrong (with multiple filters)

1. **Search Discogs** for "Moby Everything Is Wrong"
2. **Select the release** from search results
3. **Form auto-fills** with:
   - Title: "Everything Is Wrong"
   - Artist: "Moby"
   - URL: `https://www.discogs.com/release/8577393`
   
4. **Select filters**:
   - Country: France (FR)
   - Currency: EUR
   - Format: Vinyl
   - Condition: Near Mint (NM or M-)

5. **URL automatically updates** to:
   ```
   https://www.discogs.com/sell/release/8577393?ships_from=France&currency=EUR&format=Vinyl&media_condition=Near%20Mint%20(NM%20or%20M-)
   ```

6. **Helper text shows**:
   ```
   URL will be filtered by: France, EUR, Vinyl, Near Mint (NM or M-)
   ```

7. **Click "Add Item"**

8. **Result**: Item saved with marketplace URL filtered by all criteria. Clicking the URL will show only Near Mint vinyl records from France priced in EUR.

## Benefits

### For Buyers
- **Reduced Shipping Costs**: Find sellers in your region with country filter
- **Faster Delivery**: Local sellers ship quicker
- **Currency Match**: Filter by your preferred currency
- **Customs Avoidance**: EU buyers avoid customs fees from EU sellers
- **Quality Control**: Filter by condition (only Mint, Near Mint, etc.)
- **Format Specific**: Filter to show only vinyl or only CDs
- **Precise Results**: Combine all filters for exact requirements

### For Collection Management
- **Organized URLs**: All URLs point to relevant marketplace listings
- **Price Monitoring**: Monitor prices from your region
- **Direct Purchase**: Click URL to buy from local sellers

## Technical Details

### URL Format

**Discogs release marketplace URL structure:**
```
https://www.discogs.com/sell/release/{RELEASE_ID}?{FILTERS}
```

**Discogs master marketplace URL structure:**
```
https://www.discogs.com/sell/list?master_id={MASTER_ID}&{FILTERS}
```

**Available Parameters:**
- `ships_from`: Country name (URL-encoded) - e.g., `France`, `United%20Kingdom`
- `currency`: Three-letter currency code - e.g., `EUR`, `USD`, `GBP`
- `format`: Format type - `Vinyl` or `CD`
- `media_condition`: Condition grade - e.g., `Mint%20(M)`, `Near%20Mint%20(NM%20or%20M-)`

**Example with all parameters:**
```
https://www.discogs.com/sell/release/8577393?ships_from=France&currency=EUR&format=Vinyl&media_condition=Near%20Mint%20(NM%20or%20M-)
```

### Implementation

The transformation is handled by the `transformDiscogsUrl()` function:

```typescript
interface DiscogsUrlParams {
  country?: string;
  currency?: string;
  format?: string;
  condition?: string;
}

function transformDiscogsUrl(url: string, params: DiscogsUrlParams): string {
  // 1. Extract release/master ID from URL using regex
  // 2. Detect if it's a release or master URL
  // 3. Map country code to Discogs country name
  // 4. Map format from internal (vinyl/cd) to Discogs (Vinyl/CD)
  // 5. Build query parameters array
  // 6. URL-encode all values properly
  // 7. Build appropriate marketplace URL (release vs master)
  // 8. Append all query parameters
  // 9. Return transformed URL
}
```

**Triggered on:**
- Country dropdown change
- Currency dropdown change (implicit through form update)
- Format dropdown change (implicit through form update)
- Condition dropdown change
- Form submission

### Edge Cases Handled

1. **No filters selected**: URL remains unchanged
2. **Invalid country code**: Ignored, other filters still apply
3. **Non-release/master URL**: URL remains unchanged
4. **Already a marketplace URL**: Re-transforms with new filters
5. **URL with query params**: Extracts ID, replaces all params with filters
6. **Master vs Release**: Automatically detects and uses appropriate URL format
7. **Special characters in condition**: Properly URL-encoded (spaces, parentheses)
8. **Empty condition**: Uses "Any Condition", omits from URL parameters
9. **Multiple filters**: Combines all with `&` separator

## Currency Filtering

The URL now includes the `currency` parameter to filter marketplace listings by your preferred currency.

**How it works:**
1. Select currency from dropdown (EUR, USD, GBP, CHF, JPY, CAD, AUD)
2. Discogs marketplace shows only listings in that currency
3. Helps avoid currency conversion confusion
4. Particularly useful for international buyers

**EUR is Default:**
- EUR is the default currency for Discogs items
- Makes sense for EU users
- Can be changed to any supported currency
- Currency filter is optional (omit for all currencies)

## Limitations

1. **Manual URL edits**: If you manually change the URL after selecting filters, your changes are preserved until you change a filter
2. **Filter changes**: Changing any filter re-transforms the URL (overrides manual edits)
3. **Rakuten items**: No URL transformation (Rakuten doesn't support this filtering)
4. **API limitations**: Discogs may not support all parameter combinations
5. **Currency availability**: Not all sellers list in all currencies (currency filter shows only matching listings)

## FAQ

**Q: Can I manually enter a Discogs URL?**
A: Yes, if you add an item manually, the URL will be transformed when you select any filter.

**Q: What if I want the original release page URL?**
A: Clear all filter fields (country, currency, format, condition) before saving. Without filters, the URL remains unchanged.

**Q: Does this work for master releases?**
A: Yes! Master release URLs are automatically detected and transformed to the master marketplace format.

**Q: Can I change filters after adding an item?**
A: Yes, edit the item and change any filter. The URL will update accordingly.

**Q: Does the URL transformation affect price monitoring?**
A: No, price monitoring uses the release ID regardless of URL format.

**Q: Can I use multiple filters at once?**
A: Yes! You can combine country + currency + format + condition for precise filtering.

**Q: What if I only want to filter by condition, not country?**
A: You can select any combination of filters. Each is independent.

**Q: Does the format filter work if I select CD?**
A: Yes, the format filter works for both Vinyl and CD.

## Completed Features

All major features have been implemented:
- ✅ Currency parameter in URL
- ✅ Master release URL transformation
- ✅ Condition filter (all Discogs grades)
- ✅ Format filter (Vinyl/CD)
- ✅ Real-time URL updates
- ✅ Multiple filter combinations

## Potential Future Enhancements

Additional features that could be added:
- Support for multiple countries (ships_from multiple locations via Discogs API)
- Sleeve condition filter (separate from media condition)
- Price range filter
- Seller rating filter
- "Buy It Now" only filter
- Year/decade filter
- Label filter

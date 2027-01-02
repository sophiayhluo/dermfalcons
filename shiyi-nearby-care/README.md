# Find nearby care

Open the hosted page over HTTPS for location permissions. For local development, unzip the project, open a terminal inside the extracted folder, and run the following command.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the local prototype](http://127.0.0.1:8000) in your browser. Google Maps needs internet access. No build step, Google account, or developer API key is configured in this project.

## Using the map

- Choose **Use my location** and allow the browser prompt to search near you. If you previously blocked the site, change its location permission in your browser or enter a city or postal code.
- Switch between **Hospitals** and **Dermatologists**. Select a pin for more information, or open the search directly in Google Maps.
- Select **Clear location** to go back to Toronto. A manual search also replaces the current area.
- The two Toronto cards are fixed shortcuts from the original design. Select a card to focus its location or the directions icon to get directions. The cards disappear for other searches.

## Files and data

- `index.html` contains the interface.
- `styles.css` controls the responsive layout.
- `app.js` builds the map, handles searches and requests a single location reading only when the user presses the location button.
- `fonts/` contains the local fonts and their SIL Open Font License.

The app sends the search term or coordinates rounded to two decimal places to Google Maps. It stores no location history and does not request continuous tracking. Google handles the embedded map, its cookies, pins and directions under its own [privacy policy](https://policies.google.com/privacy).

The prototype uses Google's hosted map in an iframe with the output=embed URL format. It does not use the paid programmatic Places service. Google controls the search results within the frame. The parent page does not receive a list of facilities or sort locations by distance. The URL format can change. If the frame is blocked, use **Open Google Maps**. For production, see the [documented Maps Embed API](https://developers.google.com/maps/documentation/embed/embedding-map) for a supported integration with a restricted Maps Embed API key.

## Project: NEPSE Portfolio Manager

This project is a web-based application for managing a stock portfolio on the Nepal Stock Exchange (NEPSE).

### Key Features:

*   **Portfolio Management:**
    *   Add, edit, and delete stock holdings.
    *   Track quantity, buy price, stop loss, and target price for each holding.
*   **Dashboard Overview:**
    *   Displays total portfolio value, total profit/loss, and total return percentage.
    *   Visualizes sector allocation with a doughnut chart.
    *   Shows a performance overview with a bar chart of profit/loss per stock.
*   **Live Data:**
    *   Fetches live stock prices from the NEPSE API.
    *   Displays the current NEPSE index and its change.
    *   Indicates market status (open/closed) and time until the next price update.
*   **Watchlist:**
    *   Allows users to add stocks to a watchlist for monitoring.
*   **Analytics:**
    *   Provides a portfolio summary with total investment and current value.
    *   Shows top-performing stocks.
    *   Analyzes risk with metrics like sector exposure and stop-loss coverage.
*   **Calculators:**
    *   Includes a position size calculator to determine how many shares to buy based on risk tolerance.
    *   Features a risk/reward calculator.

### Technical Details:

*   **Frontend:**
    *   The application is built with HTML, CSS, and vanilla JavaScript.
    *   It uses the Chart.js library for creating charts.
*   **API:**
    *   The application fetches data from the following APIs:
        *   `https://nepalstock.onrender.com`
        *   `https://nepseapi.surajrimal.dev`
    *   It has fallback mechanisms to handle API failures, including using CORS proxies and loading mock data.

### File Structure:

*   `index.html`: The main HTML file for the application.
*   `app.js`: Contains all the JavaScript logic for the application, including the `NEPSEPortfolioManager` class.
*   `style.css`: The stylesheet for the application.

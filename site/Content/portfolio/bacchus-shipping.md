<!-- The text on this item's portfolio page. Based on the project's README (private repository); edit it freely. -->

An online drinks shop with home delivery: wine, beer, cider, spirits and alcohol-free drinks, delivered in a two-hour window. It is a school group project by Kim Lindberg, John Young and me, working as equals: all three of us planned, designed, coded and tested.

**Try it:** [bacchus-shipping.azurewebsites.net](https://bacchus-shipping.azurewebsites.net). The login page has one-click demo accounts for every role. Nothing is sold or delivered, and all data is made up. The first visit after a quiet spell can take up to a minute, while the free hosting wakes up.

## Four roles, one order flow

| Role | What they do |
| --- | --- |
| Customer | Browses, fills the cart, picks a delivery window and places the order |
| Shop staff | Prepares orders and keeps stock and products up to date |
| Driver | Picks orders up, checks the customer's ID at the door, marks them delivered |
| Admin | Manages users, campaigns, delivery zones and sees the analytics |

An order goes Placed → Preparing → handed to a driver → Out for delivery → Delivered. If the driver can't check the ID, the order is refused, cancelled and the stock goes back on the shelf.

## Business rules, tested

The rules live on the server, never in the browser:

- **Age:** 20 or older, checked at an age gate, at registration, at checkout and by the driver.
- **Prices** always come from the database at checkout. Overlapping campaigns don't stack; the biggest discount applies.
- **Delivery zones** match the postal code by the longest prefix, each with its own fee and minimum order.
- **Stock** is a concurrency token, so two customers can't both buy the last bottle.

56 **xUnit** tests cover these rules and the whole order → delivery flow.

## Real drinks

The catalogue is real drinks sold in Sweden, imported once from Open Food Facts with a Python script: names, volumes, alcohol, ingredients and photos (prices and stock are made up). Every product page credits Open Food Facts and the photographer.

## On Azure

The live demo runs on Azure's free tiers: **App Service** (Linux) for the site and the API, and **Azure SQL Database**. The same code runs on MySQL on our own computers. One setting picks the database, and each database has its own EF Core migrations. The web app signs in to the database with its **managed identity**, so there is no database password anywhere.

## Built with

**C#**, **ASP.NET Core 10 Web API**, **Entity Framework Core 10**, **MySQL** and **Azure SQL**, **React 18** with **TypeScript** and **Tailwind CSS**, **xUnit**, and **Azure App Service**. Cookie sign-in with role-based access, rate limiting, security headers, and the whole site in English and Swedish.

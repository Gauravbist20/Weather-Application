const API_KEY = "9171e32645194c70adc17002dd9edcee";

const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const weatherResult = document.getElementById("weatherResult");
const forecastContainer = document.getElementById("forecastContainer");

let weatherChart = null;

searchBtn.addEventListener("click", () => {
    const city = cityInput.value.trim();

    if (city === "") {
        alert("Please enter a city name");
        return;
    }

    getWeather(city);
});

cityInput.addEventListener("keypress", event => {
    if (event.key === "Enter") {
        const city = cityInput.value.trim();

        if (city !== "") {
            getWeather(city);
        }
    }
});

async function getWeather(city) {
    try {
        weatherResult.innerHTML = "Loading...";

        const url = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${API_KEY}&units=metric`;
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("City not found");
        }

        const data = await response.json();

        displayWeather(data);
        saveSearch(city);
        getForecast(data.coord.lat, data.coord.lon, data);

    } catch (error) {
        weatherResult.innerHTML = `<p class="error">${error.message}</p>`;
    }
}

function displayWeather(data) {
    const temperature = Math.round(data.main.temp);
    const feelsLike = Math.round(data.main.feels_like);

    weatherResult.innerHTML = `
        <div class="weather-card">
            <h2>${data.name}, ${data.sys.country}</h2>
            <img src="https://openweathermap.org/img/wn/${data.weather[0].icon}@2x.png">
            <h1>${temperature}°C</h1>
            <p>${data.weather[0].description}</p>

            <div class="weather-details">
                <p><strong>Feels Like:</strong> ${feelsLike}°C</p>
                <p><strong>Humidity:</strong> ${data.main.humidity}%</p>
                <p><strong>Wind:</strong> ${data.wind.speed} m/s</p>
                <p><strong>Pressure:</strong> ${data.main.pressure} hPa</p>
            </div>
        </div>
    `;
}

async function getForecast(lat, lon, currentWeather) {
    try {
        const url = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`;
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Forecast unavailable");
        }

        const data = await response.json();

        displayForecast(data, currentWeather);

    } catch (error) {
        forecastContainer.innerHTML = `<p>${error.message}</p>`;
    }
}

function displayForecast(data, currentWeather) {
    forecastContainer.innerHTML = "";

    const today = new Date();

    const todayCard = document.createElement("div");
    todayCard.classList.add("forecast-card");

    todayCard.innerHTML = `
        <h3>Today</h3>
        <img src="https://openweathermap.org/img/wn/${currentWeather.weather[0].icon}@2x.png">
        <h2>${Math.round(currentWeather.main.temp)}°C</h2>
        <p>${currentWeather.weather[0].description}</p>
        <p>Humidity: ${currentWeather.main.humidity}%</p>
    `;

    forecastContainer.appendChild(todayCard);

    const forecastDays = {};
    
    data.list.forEach(item => {
        const date = new Date(item.dt * 1000);
        const dateKey = date.toDateString();

        if (date.toDateString() !== today.toDateString()) {
            if (!forecastDays[dateKey]) {
                forecastDays[dateKey] = item;
            }
        }
    });

    const nextDays = Object.values(forecastDays).slice(0, 4);

    nextDays.forEach(item => {
        const date = new Date(item.dt * 1000);

        const day = date.toLocaleDateString("en-US", {
            weekday: "short",
            month: "short",
            day: "numeric"
        });

        const temp = Math.round(item.main.temp);
        const icon = item.weather[0].icon;
        const description = item.weather[0].description;

        const card = document.createElement("div");
        card.classList.add("forecast-card");

        card.innerHTML = `
            <h3>${day}</h3>
            <img src="https://openweathermap.org/img/wn/${icon}@2x.png">
            <h2>${temp}°C</h2>
            <p>${description}</p>
            <p>Humidity: ${item.main.humidity}%</p>
        `;

        forecastContainer.appendChild(card);
    });

    createTemperatureChart(nextDays, currentWeather);
}

function createTemperatureChart(forecast, currentWeather) {
    const labels = ["Today"];

    const temperatures = [
        Math.round(currentWeather.main.temp)
    ];

    forecast.forEach(item => {
        const date = new Date(item.dt * 1000);

        labels.push(
            date.toLocaleDateString("en-US", {
                weekday: "short"
            })
        );

        temperatures.push(
            Math.round(item.main.temp)
        );
    });

    const canvas = document.getElementById("weatherChart");

    if (!canvas) {
        return;
    }

    if (weatherChart !== null) {
        weatherChart.destroy();
    }

    weatherChart = new Chart(canvas, {
        type: "line",

        data: {
            labels: labels,

            datasets: [{
                label: "Temperature (°C)",
                data: temperatures,
                borderWidth: 2,
                tension: 0.3
            }]
        },

        options: {
            responsive: true,

            plugins: {
                legend: {
                    display: true
                }
            },

            scales: {
                y: {
                    beginAtZero: false
                }
            }
        }
    });
}

function saveSearch(city) {
    let searches =
        JSON.parse(localStorage.getItem("weatherSearches")) || [];

    searches = searches.filter(
        item => item.toLowerCase() !== city.toLowerCase()
    );

    searches.unshift(city);

    searches = searches.slice(0, 5);

    localStorage.setItem(
        "weatherSearches",
        JSON.stringify(searches)
    );

    displayPreviousSearches();
}

function displayPreviousSearches() {
    const searchList =
        document.getElementById("searchList");

    if (!searchList) {
        return;
    }

    const searches =
        JSON.parse(localStorage.getItem("weatherSearches")) || [];

    searchList.innerHTML = "";

    searches.forEach(city => {
        const button =
            document.createElement("button");

        button.textContent = city;

        button.addEventListener("click", () => {
            getWeather(city);
        });

        searchList.appendChild(button);
    });
}

function getCurrentLocation() {
    if (!navigator.geolocation) {
        alert("Geolocation is not supported by your browser.");
        return;
    }

    navigator.geolocation.getCurrentPosition(
        async position => {
            const lat = position.coords.latitude;
            const lon = position.coords.longitude;

            try {
                const url =
                    `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`;

                const response = await fetch(url);

                if (!response.ok) {
                    throw new Error("Unable to get weather data");
                }

                const data = await response.json();

                displayWeather(data);
                saveSearch(data.name);
                getForecast(lat, lon, data);

            } catch (error) {
                weatherResult.innerHTML =
                    `<p>${error.message}</p>`;
            }
        },

        () => {
            alert("Location permission denied.");
        }
    );
}

displayPreviousSearches();
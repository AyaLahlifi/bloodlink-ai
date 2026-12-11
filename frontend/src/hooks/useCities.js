
import { useCallback, useEffect, useState } from "react";
import { fetchCities } from "../api/auth";

let cachedCities = null;
let pendingRequest = null;

function loadCities() {
  if (cachedCities) return Promise.resolve(cachedCities);

  if (!pendingRequest) {
    pendingRequest = fetchCities()
      .then((data) => {
        if (!Array.isArray(data)) {
          throw new Error("Réponse inattendue de GET /cities");
        }

        cachedCities = data.filter(
          (city) => typeof city === "string" && city.trim() !== "",
        );

        return cachedCities;
      })
      .finally(() => {
        pendingRequest = null;
      });
  }

  return pendingRequest;
}

export function useCities() {
  const [state, setState] = useState(() =>
    cachedCities
      ? { status: "success", cities: cachedCities }
      : { status: "loading", cities: [] },
  );

  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    loadCities()
      .then((cities) => {
        if (active) setState({ status: "success", cities });
      })
      .catch(() => {
        if (active) setState({ status: "error", cities: [] });
      });

    return () => {
      active = false;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setState({ status: "loading", cities: [] });
    setAttempt((n) => n + 1);
  }, []);

  return { ...state, retry };
}

export function cityOptions(cities, currentCity) {
  const current =
    typeof currentCity === "string" ? currentCity.trim() : "";

  if (!current || cities.includes(current)) return cities;

  return [current, ...cities];
}

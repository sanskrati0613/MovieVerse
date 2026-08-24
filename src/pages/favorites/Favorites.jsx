import React, { useEffect, useState } from "react";
import {
    collection,
    getDocs,
    deleteDoc,
    doc,
} from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";

import { auth, db } from "../../firebase";
import MovieCard from "../../components/movieCard/MovieCard";

import "./style.scss";

const Favorites = () => {
    const [favorites, setFavorites] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (!user) {
                setFavorites([]);
                setLoading(false);
                return;
            }

            try {
                const favoritesRef = collection(
                    db,
                    "users",
                    user.uid,
                    "favorites"
                );

                const snapshot = await getDocs(favoritesRef);

                const movies = snapshot.docs.map((doc) => doc.data());

                setFavorites(movies);
            } catch (error) {
                console.error("Error fetching favorites:", error);
                setFavorites([]);
            } finally {
                setLoading(false);
            }
        });

        return () => unsubscribe();
    }, []);

    const removeFromFavorites = async (movieId) => {
        const user = auth.currentUser;

        if (!user) {
            alert("Please login to manage your favorites.");
            return;
        }

        try {
            const movieRef = doc(
                db,
                "users",
                user.uid,
                "favorites",
                String(movieId)
            );

            await deleteDoc(movieRef);

            setFavorites((prev) =>
                prev.filter((movie) => movie.id !== movieId)
            );

            alert("Movie removed from favorites!");
        } catch (error) {
            console.error("Error removing favorite:", error);
            alert("Failed to remove movie from favorites.");
        }
    };

    return (
      <div className="favorites-page">
        <h2>My Favorites</h2>

        {loading ? (
          <p>Loading your favorites...</p>
        ) : favorites.length === 0 ? (
          <p>No movies in your favorites yet!</p>
        ) : (
          <div className="movie-grid">
            {favorites.map((movie) => (
              <div className="favorites-item" key={movie.id}>
                <MovieCard data={movie} mediaType={movie.media_type} />

                <button
                  className="removeBtn"
                  onClick={() => removeFromFavorites(movie.id)}
                >
                  Remove from Favorites
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    );
};

export default Favorites;
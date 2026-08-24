import React, { useEffect, useState } from "react";
import { collection, getDocs, deleteDoc, doc } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";

import { auth, db } from "../../firebase";
import MovieCard from "../../components/movieCard/MovieCard";

import "./style.scss";

const Watchlist = () => {
    const [watchlist, setWatchlist] = useState([]);
    const [loading, setLoading] = useState(true);

    const removeFromWatchlist = async (movieId) => {
    const user = auth.currentUser;

    if (!user) {
        alert("Please login to manage your watchlist.");
        return;
    }

    try {
        const movieRef = doc(
            db,
            "users",
            user.uid,
            "watchlist",
            String(movieId)
        );

        await deleteDoc(movieRef);

        setWatchlist((prev) =>
            prev.filter((movie) => movie.id !== movieId)
        );

        alert("Movie removed from watchlist!");
    } catch (error) {
        console.error("Error removing movie:", error);
        alert("Failed to remove movie from watchlist.");
    }
};

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (!user) {
                setWatchlist([]);
                setLoading(false);
                return;
            }

            try {
                const watchlistRef = collection(
                    db,
                    "users",
                    user.uid,
                    "watchlist"
                );

                const snapshot = await getDocs(watchlistRef);

                const movies = snapshot.docs.map((doc) => doc.data());

                setWatchlist(movies);
            } catch (error) {
                console.error("Error fetching watchlist:", error);
                setWatchlist([]);
            } finally {
                setLoading(false);
            }
        });

        return () => unsubscribe();
    }, []);

    return (
      <div className="watchlist-page">
        <h2>My Watchlist</h2>

        {loading ? (
          <p>Loading your watchlist...</p>
        ) : watchlist.length === 0 ? (
          <p>No movies in your watchlist yet!</p>
        ) : (
          <div className="movie-grid">
            {watchlist.map((movie) => (
              <div className="watchlist-item" key={movie.id}>
                <MovieCard data={movie} mediaType={movie.media_type} />

                <button
                  className="removeBtn"
                  onClick={() => removeFromWatchlist(movie.id)}
                >
                  Remove from Watchlist
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    );
};

export default Watchlist;
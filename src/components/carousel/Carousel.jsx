import React, { useEffect, useRef, useState } from "react";
import {
    BsFillArrowLeftCircleFill,
    BsFillArrowRightCircleFill,
} from "react-icons/bs";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import dayjs from "dayjs";
import {
    collection,
    deleteDoc,
    doc,
    getDocs,
    setDoc,
} from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { auth, db } from "../../firebase";

import ContentWrapper from "../contentWrapper/ContentWrapper";
import Img from "../lazyLoadImage/Img";
import PosterFallback from "../../assets/no-poster.png";
import CircleRating from "../circleRating/CircleRating";
import Genres from "../genres/Genres";

import "./style.scss";

const Carousel = ({ data, loading, endpoint, title }) => {
    const carouselContainer = useRef();
    const { url } = useSelector((state) => state.home);
    const navigate = useNavigate();

    const [watchlist, setWatchlist] = useState({});
    const [favorites, setFavorites] = useState({});

    // ---------------------------------------
    // Load user's Watchlist & Favorites
    // ---------------------------------------
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (!user) {
                setWatchlist({});
                setFavorites({});
                return;
            }

            try {
                // Get Watchlist
                const watchlistRef = collection(
                    db,
                    "users",
                    user.uid,
                    "watchlist"
                );

                const watchlistSnapshot = await getDocs(watchlistRef);

                const watchlistData = {};

                watchlistSnapshot.docs.forEach((movie) => {
                    watchlistData[movie.id] = true;
                });

                setWatchlist(watchlistData);

                // Get Favorites
                const favoritesRef = collection(
                    db,
                    "users",
                    user.uid,
                    "favorites"
                );

                const favoritesSnapshot = await getDocs(favoritesRef);

                const favoritesData = {};

                favoritesSnapshot.docs.forEach((movie) => {
                    favoritesData[movie.id] = true;
                });

                setFavorites(favoritesData);
            } catch (error) {
                console.error(
                    "Error loading Watchlist/Favorites:",
                    error
                );
            }
        });

        return () => unsubscribe();
    }, []);

    // ---------------------------------------
    // Carousel navigation
    // ---------------------------------------
    const navigation = (dir) => {
        const container = carouselContainer.current;

        const scrollAmount =
            dir === "left"
                ? container.scrollLeft - (container.offsetWidth + 20)
                : container.scrollLeft + (container.offsetWidth + 20);

        container.scrollTo({
            left: scrollAmount,
            behavior: "smooth",
        });
    };

    // ---------------------------------------
    // Toggle Watchlist
    // ---------------------------------------
    const toggleWatchlist = async (movie) => {
        const user = auth.currentUser;

        if (!user) {
            alert("Please login to manage your watchlist.");
            return;
        }

        const movieRef = doc(
            db,
            "users",
            user.uid,
            "watchlist",
            String(movie.id)
        );

        try {
            if (watchlist[movie.id]) {
                // Remove movie
                await deleteDoc(movieRef);

                setWatchlist((prev) => {
                    const updated = { ...prev };
                    delete updated[movie.id];
                    return updated;
                });

                alert("Movie removed from watchlist!");
            } else {
                // Add movie
                await setDoc(movieRef, {
                    id: movie.id,
                    title: movie.title || movie.name,
                    poster_path: movie.poster_path || null,
                    backdrop_path: movie.backdrop_path || null,
                    media_type:
                        movie.media_type || endpoint || "movie",
                    vote_average: movie.vote_average || 0,
                    release_date:
                        movie.release_date ||
                        movie.first_air_date ||
                        "",
                    genre_ids: movie.genre_ids || [],
                });

                setWatchlist((prev) => ({
                    ...prev,
                    [movie.id]: true,
                }));

                alert("Movie added to watchlist!");
            }
        } catch (error) {
            console.error("Error updating watchlist:", error);
            alert("Failed to update watchlist.");
        }
    };

    // ---------------------------------------
    // Toggle Favorites
    // ---------------------------------------
    const toggleFavorite = async (movie) => {
        const user = auth.currentUser;

        if (!user) {
            alert("Please login to manage your favorites.");
            return;
        }

        const favoriteRef = doc(
            db,
            "users",
            user.uid,
            "favorites",
            String(movie.id)
        );

        try {
            if (favorites[movie.id]) {
                // Remove movie
                await deleteDoc(favoriteRef);

                setFavorites((prev) => {
                    const updated = { ...prev };
                    delete updated[movie.id];
                    return updated;
                });

                alert("Movie removed from favorites!");
            } else {
                // Add movie
                await setDoc(favoriteRef, {
                    id: movie.id,
                    title: movie.title || movie.name,
                    poster_path: movie.poster_path || null,
                    backdrop_path: movie.backdrop_path || null,
                    media_type:
                        movie.media_type || endpoint || "movie",
                    vote_average: movie.vote_average || 0,
                    release_date:
                        movie.release_date ||
                        movie.first_air_date ||
                        "",
                    genre_ids: movie.genre_ids || [],
                });

                setFavorites((prev) => ({
                    ...prev,
                    [movie.id]: true,
                }));

                alert("Movie added to favorites!");
            }
        } catch (error) {
            console.error("Error updating favorites:", error);
            alert("Failed to update favorites.");
        }
    };

    // ---------------------------------------
    // Skeleton item
    // ---------------------------------------
    const skItem = () => (
        <div className="skeletonItem">
            <div className="posterBlock skeleton"></div>

            <div className="textBlock">
                <div className="title skeleton"></div>
                <div className="date skeleton"></div>
            </div>
        </div>
    );

    return (
        <div className="carousel">
            <ContentWrapper>
                {title && (
                    <div className="carouselTitle">
                        {title}
                    </div>
                )}

                <BsFillArrowLeftCircleFill
                    className="carouselLeftNav arrow"
                    onClick={() => navigation("left")}
                />

                <BsFillArrowRightCircleFill
                    className="carouselRighttNav arrow"
                    onClick={() => navigation("right")}
                />

                {!loading ? (
                    <div
                        className="carouselItems"
                        ref={carouselContainer}
                    >
                        {data?.map((item) => {
                            const posterUrl = item.poster_path
                                ? url.poster + item.poster_path
                                : PosterFallback;

                            const isInWatchlist =
                                watchlist[item.id];

                            const isFavorite =
                                favorites[item.id];

                            return (
                                <div
                                    key={item.id}
                                    className="carouselItem"
                                >
                                    <div
                                        className="posterBlock"
                                        onClick={() =>
                                            navigate(
                                                `/${item.media_type || endpoint}/${item.id}`
                                            )
                                        }
                                    >
                                        <Img src={posterUrl} />

                                        <CircleRating
                                            rating={item.vote_average.toFixed(
                                                1
                                            )}
                                        />

                                        <Genres
                                            data={item.genre_ids.slice(
                                                0,
                                                2
                                            )}
                                        />
                                    </div>

                                    <div className="textBlock">
                                        <span className="title">
                                            {item.title || item.name}
                                        </span>

                                        <span className="date">
                                            {dayjs(
                                                item.release_date ||
                                                    item.first_air_date
                                            ).format(
                                                "MMM D, YYYY"
                                            )}
                                        </span>

                                        <button
                                            className={`watchlistBtn ${
                                                isInWatchlist
                                                    ? "active"
                                                    : ""
                                            }`}
                                            onClick={() =>
                                                toggleWatchlist(
                                                    item
                                                )
                                            }
                                        >
                                            {isInWatchlist
                                                ? "✓ In Watchlist"
                                                : "+ Add to Watchlist"}
                                        </button>

                                        <button
                                            className={`favoriteBtn ${
                                                isFavorite
                                                    ? "active"
                                                    : ""
                                            }`}
                                            onClick={() =>
                                                toggleFavorite(
                                                    item
                                                )
                                            }
                                        >
                                            {isFavorite
                                                ? "♥ Favorited"
                                                : "♡ Add to Favorites"}
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="loadingSkeleton">
                        {skItem()}
                        {skItem()}
                        {skItem()}
                        {skItem()}
                        {skItem()}
                    </div>
                )}
            </ContentWrapper>
        </div>
    );
};

export default Carousel;
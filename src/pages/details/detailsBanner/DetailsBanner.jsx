import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import dayjs from "dayjs";
import {
    doc,
    setDoc,
    getDoc,
    deleteDoc,
} from "firebase/firestore";
import { auth, db } from "../../../firebase";
import { onAuthStateChanged } from "firebase/auth";

import "./style.scss";

import ContentWrapper from "../../../components/contentWrapper/ContentWrapper";
import useFetch from "../../../hooks/useFetch";
import Genres from "../../../components/genres/Genres";
import CircleRating from "../../../components/circleRating/CircleRating";
import Img from "../../../components/lazyLoadImage/Img.jsx";
import PosterFallback from "../../../assets/no-poster.png";
import { PlayIcon } from "../Playbtn";
import VideoPopup from "../../../components/videoPopup/VideoPopup";

const DetailsBanner = ({ video, crew }) => {
    const [show, setShow] = useState(false);
    const [videoId, setVideoId] = useState(null);

    const [inWatchlist, setInWatchlist] = useState(false);
    const [inFavorites, setInFavorites] = useState(false);

    const { mediaType, id } = useParams();
    const { data, loading } = useFetch(`/${mediaType}/${id}`);

    const { url } = useSelector((state) => state.home);

    const _genres = data?.genres?.map((g) => g.id);

    const director = crew?.filter((f) => f.job === "Director");

    const writer = crew?.filter(
        (f) =>
            f.job === "Screenplay" ||
            f.job === "Story" ||
            f.job === "Writer"
    );

    // Check whether movie is already in watchlist/favorites
    useEffect(() => {
    if (!id) return;

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
        if (!user) {
            setInWatchlist(false);
            setInFavorites(false);
            return;
        }

        try {
            const watchlistRef = doc(
                db,
                "users",
                user.uid,
                "watchlist",
                String(id)
            );

            const favoritesRef = doc(
                db,
                "users",
                user.uid,
                "favorites",
                String(id)
            );

            const [watchlistSnapshot, favoritesSnapshot] =
                await Promise.all([
                    getDoc(watchlistRef),
                    getDoc(favoritesRef),
                ]);

            setInWatchlist(watchlistSnapshot.exists());
            setInFavorites(favoritesSnapshot.exists());
        } catch (error) {
            console.error("Error checking saved status:", error);
        }
    });

    return () => unsubscribe();
}, [id]);

    // Add/remove Watchlist
    const toggleWatchlist = async () => {
        const user = auth.currentUser;

        if (!user) {
            alert("Please login to manage your watchlist.");
            return;
        }

        if (!data) return;

        try {
            const movieRef = doc(
                db,
                "users",
                user.uid,
                "watchlist",
                String(data.id)
            );

            if (inWatchlist) {
                await deleteDoc(movieRef);
                setInWatchlist(false);
                alert("Removed from watchlist!");
            } else {
                await setDoc(movieRef, {
                    id: data.id,
                    title: data.title || data.name,
                    poster_path: data.poster_path || null,
                    backdrop_path: data.backdrop_path || null,
                    media_type: mediaType,
                    vote_average: data.vote_average || 0,
                    release_date:
                        data.release_date ||
                        data.first_air_date ||
                        "",
                    genre_ids: data.genres
                        ? data.genres.map((genre) => genre.id)
                        : [],
                });

                setInWatchlist(true);
                alert("Added to watchlist!");
            }
        } catch (error) {
            console.error("Error updating watchlist:", error);
            alert("Failed to update watchlist.");
        }
    };

    // Add/remove Favorites
    const toggleFavorites = async () => {
        const user = auth.currentUser;

        if (!user) {
            alert("Please login to manage your favorites.");
            return;
        }

        if (!data) return;

        try {
            const favoriteRef = doc(
                db,
                "users",
                user.uid,
                "favorites",
                String(data.id)
            );

            if (inFavorites) {
                await deleteDoc(favoriteRef);
                setInFavorites(false);
                alert("Removed from favorites!");
            } else {
                await setDoc(favoriteRef, {
                    id: data.id,
                    title: data.title || data.name,
                    poster_path: data.poster_path || null,
                    backdrop_path: data.backdrop_path || null,
                    media_type: mediaType,
                    vote_average: data.vote_average || 0,
                    release_date:
                        data.release_date ||
                        data.first_air_date ||
                        "",
                    genre_ids: data.genres
                        ? data.genres.map((genre) => genre.id)
                        : [],
                });

                setInFavorites(true);
                alert("Added to favorites!");
            }
        } catch (error) {
            console.error("Error updating favorites:", error);
            alert("Failed to update favorites.");
        }
    };

    const toHoursAndMinutes = (totalMinutes) => {
        const hours = Math.floor(totalMinutes / 60);
        const minutes = totalMinutes % 60;

        return `${hours}h${minutes > 0 ? ` ${minutes}m` : ""}`;
    };

    return (
        <div className="detailsBanner">
            {!loading ? (
                <>
                    {!!data && (
                        <React.Fragment>
                            <div className="backdrop-img">
                                <Img
                                    src={
                                        data.backdrop_path
                                            ? url.backdrop +
                                              data.backdrop_path
                                            : PosterFallback
                                    }
                                />
                            </div>

                            <div className="opacity-layer"></div>

                            <ContentWrapper>
                                <div className="content">
                                    <div className="left">
                                        {data.poster_path ? (
                                            <Img
                                                className="posterImg"
                                                src={
                                                    url.poster +
                                                    data.poster_path
                                                }
                                            />
                                        ) : (
                                            <Img
                                                className="posterImg"
                                                src={PosterFallback}
                                            />
                                        )}
                                    </div>

                                    <div className="right">
                                        <div className="title">
                                            {`${data.name || data.title} (${dayjs(
                                                data.release_date ||
                                                    data.first_air_date
                                            ).format("YYYY")})`}
                                        </div>

                                        <div className="subtitle">
                                            {data.tagline}
                                        </div>

                                        <Genres data={_genres} />

                                        <div className="row">
                                            <CircleRating
                                                rating={data.vote_average.toFixed(
                                                    1
                                                )}
                                            />

                                            <div
                                                className="playbtn"
                                                onClick={() => {
                                                    if (video?.key) {
                                                        setShow(true);
                                                        setVideoId(
                                                            video.key
                                                        );
                                                    }
                                                }}
                                            >
                                                <PlayIcon />

                                                <span className="text">
                                                    Watch Trailer
                                                </span>
                                            </div>
                                        </div>

                                        {/* Watchlist and Favorites */}
                                        <div className="detailsActions">
                                            <button
                                                className={`detailsWatchlistBtn ${
                                                    inWatchlist
                                                        ? "active"
                                                        : ""
                                                }`}
                                                onClick={toggleWatchlist}
                                            >
                                                {inWatchlist
                                                    ? "✓ In Watchlist"
                                                    : "+ Add to Watchlist"}
                                            </button>

                                            <button
                                                className={`detailsFavoriteBtn ${
                                                    inFavorites
                                                        ? "active"
                                                        : ""
                                                }`}
                                                onClick={toggleFavorites}
                                            >
                                                {inFavorites
                                                    ? "♥ Favorited"
                                                    : "♡ Add to Favorites"}
                                            </button>
                                        </div>

                                        <div className="overview">
                                            <div className="heading">
                                                Overview
                                            </div>

                                            <div className="description">
                                                {data.overview}
                                            </div>
                                        </div>

                                        <div className="info">
                                            {data.status && (
                                                <div className="infoItem">
                                                    <span className="text bold">
                                                        Status:{" "}
                                                    </span>

                                                    <span className="text">
                                                        {data.status}
                                                    </span>
                                                </div>
                                            )}

                                            {(data.release_date ||
                                                data.first_air_date) && (
                                                <div className="infoItem">
                                                    <span className="text bold">
                                                        Release Date:{" "}
                                                    </span>

                                                    <span className="text">
                                                        {dayjs(
                                                            data.release_date ||
                                                                data.first_air_date
                                                        ).format(
                                                            "MMM D, YYYY"
                                                        )}
                                                    </span>
                                                </div>
                                            )}

                                            {data.runtime && (
                                                <div className="infoItem">
                                                    <span className="text bold">
                                                        Runtime:{" "}
                                                    </span>

                                                    <span className="text">
                                                        {toHoursAndMinutes(
                                                            data.runtime
                                                        )}
                                                    </span>
                                                </div>
                                            )}
                                        </div>

                                        {director?.length > 0 && (
                                            <div className="info">
                                                <span className="text bold">
                                                    Director:{" "}
                                                </span>

                                                <span className="text">
                                                    {director.map((d, i) => (
                                                        <span key={i}>
                                                            {d.name}
                                                            {director.length -
                                                                1 !== i &&
                                                                ", "}
                                                        </span>
                                                    ))}
                                                </span>
                                            </div>
                                        )}

                                        {writer?.length > 0 && (
                                            <div className="info">
                                                <span className="text bold">
                                                    Writer:{" "}
                                                </span>

                                                <span className="text">
                                                    {writer.map((d, i) => (
                                                        <span key={i}>
                                                            {d.name}
                                                            {writer.length -
                                                                1 !== i &&
                                                                ", "}
                                                        </span>
                                                    ))}
                                                </span>
                                            </div>
                                        )}

                                        {data?.created_by?.length > 0 && (
                                            <div className="info">
                                                <span className="text bold">
                                                    Creator:{" "}
                                                </span>

                                                <span className="text">
                                                    {data.created_by.map(
                                                        (d, i) => (
                                                            <span key={i}>
                                                                {d.name}
                                                                {data
                                                                    .created_by
                                                                    .length -
                                                                    1 !==
                                                                    i && ", "}
                                                            </span>
                                                        )
                                                    )}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <VideoPopup
                                    show={show}
                                    setShow={setShow}
                                    videoId={videoId}
                                    setVideoId={setVideoId}
                                />
                            </ContentWrapper>
                        </React.Fragment>
                    )}
                </>
            ) : (
                <div className="detailsBannerSkeleton">
                    <ContentWrapper>
                        <div className="left skeleton"></div>

                        <div className="right">
                            <div className="row skeleton"></div>
                            <div className="row skeleton"></div>
                            <div className="row skeleton"></div>
                            <div className="row skeleton"></div>
                            <div className="row skeleton"></div>
                            <div className="row skeleton"></div>
                            <div className="row skeleton"></div>
                        </div>
                    </ContentWrapper>
                </div>
            )}
        </div>
    );
};

export default DetailsBanner;
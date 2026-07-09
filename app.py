from dotenv import load_dotenv
import os
import streamlit as st
import pickle
import pandas as pd
import requests
st.title("Develop by Arun kumar maurya")

load_dotenv()

API_KEY = st.secrets.get("TMDB_API_KEY") or os.getenv("TMDB_API_KEY")



def fetch_poster(movie_id):
    url = f'https://api.themoviedb.org/3/movie/{movie_id}?api_key={API_KEY}&language=en-US'

    response = requests.get(url)

    data = response.json()
    return "https://image.tmdb.org/t/p/w500/" + data['poster_path']


similarity = pickle.load(open('models/similarity.pkl','rb'))

def recommend(movie):
    movie_index = movies[movies['title'] == movie].index[0]
    distances = similarity[movie_index] 
    movies_distance = sorted(list(enumerate(distances)),reverse=True, key =lambda x:x[1])[1:6]

    recommended_movies = []
    recommended_movies_posters = []

    for i in movies_distance:
        movie_id =movies.iloc[i[0]].movie_id
        # fatch movie id and store in movie_id
        recommended_movies.append(movies.iloc[i[0]].title)

        # fatch poster from api and store
        recommended_movies_posters.append(fetch_poster(movie_id))

    return recommended_movies, recommended_movies_posters


movies = pickle.load(open('models/movies.pkl','rb'))
movies_title = movies['title'].values

st.title("Movie Recommender System")

selected_movie_name = st.selectbox(
    "How would you like to be contacted?",
    (movies_title),
)
if st.button("Recommend"):
    names,posters = recommend(selected_movie_name)

    
    cols = st.columns(5)

    for i in range(5):
        with cols[i]:
            st.image(posters[i], use_container_width=True)
            st.write(names[i])
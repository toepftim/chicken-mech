ffmpeg -y -i chicken-mech.png -filter_complex "[0:v]hflip[m];[0:v][m]hstack" mech-sprites.png
ffmpeg -y -i chicken-mech.png -vf "crop=32:32:0:0" mech-idle.png       

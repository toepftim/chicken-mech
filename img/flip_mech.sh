ffmpeg -i chicken-mech.png -filter_complex "[0:v]hflip[m];[0:v][m]hstack" mech-sprites.png


for i in 0 1 2 3; do ( perl -e 'alarm 50; exec @ARGV' ../venv/bin/python leaves.py $i | tail -1 ) & done; wait
for i in 4 5 6 7; do ( perl -e 'alarm 50; exec @ARGV' ../venv/bin/python leaves.py $i | tail -1 ) & done; wait
../venv/bin/python leaves.py join | tail -1

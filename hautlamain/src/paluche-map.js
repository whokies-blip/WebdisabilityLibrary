// The land of laundry, in pieces. Each piece starts and ends on flat ground, so any piece can follow any other; a test plays through all of them.
// Last line: the ground (# three blocks deep, space a hole). Above it, line after line, one block higher each time.
//  # ground   = shelf (one can jump up through it)   B brick (a fist breaks it)   G gift   H gift with a heart   o button   * star
//  ^ pins   T cushion that bounces   c shelf that gives way   L lamp (a spark lights it)   x block that needs the lamp   X block that the lamp takes away
//  s sock   j jumping sock   m moth   p pincushion (only a spark helps)   - hanger that slides   | hanger that goes up and down
const P = (level, tip, text) => ({ level, tip, rows: text.split('\n').slice(1, -1) });
export const PIECES = [
  P(0, 'walk', `
     ooo
               
          s
###############
`), P(0, 'jump', `
       oo
      ####
    ######
################
`), P(0, 'jump', `
     ooo

            
####   #####
`), P(0, 'jump', `
     G   GoG

               
         s
################
`), P(0, 'jump', `
          oo
           
          ===
     oo
    ===

####          ###
`), P(0, 'jump', `
     oooo

      ^^
###############
`), P(0, 'jump', `
        oo
        ##
      ####  s
    ######
##################
`), P(0, 'jump', `
    oo      oo

      s   G
################
`), P(0, 'jump', `
      oo   oo

            
####  ###  ####
`), P(1, 'bounce', `
        *
        o

        o

        
        T
#################
`), P(1, 'ball', `
      BB
      BB
      BB
      BB  ooo
###############
`), P(1, 'ball', `
      ########
      ########
      ########
        oooo
####################
`), P(1, 'glide', `
      o  o  o

                
              
####         ######
`), P(1, 'ball', `
    #BB#
    #* #
    ####   oo
################
`), P(1, 'stomp', `
       ooo
      m
      
    s      s
#################
`), P(1, 'stomp', `
      ooo
              
         
        j
###############
`), P(1, 'jump', `
             *
            ===
      oo
      ===
   
           ^^
#####   ###########
`), P(1, 'jump', `
     oo oo oo

                
####cccccccc####
`), P(1, 'ball', `
     oooooo
     BBBBBB
     G    G
  
        s
##################
`), P(1, 'bounce', `
              oo
             ####
             ####
             ####
             ####
         T   ####
####################
`), P(2, 'spark', `
          X
          X
          X
          X  oo
      L   X
################
`), P(2, 'spark', `
       oo

               
            L
####xxxxxxxx#####
`), P(2, 'spark', `
        oo

      
        p
#################
`), P(2, 'ride', `
       oo    oo

                
####     -      ####
`), P(2, 'ride', `
              oo
             ####
             ####
             ####
         |   ####
####################
`), P(2, 'glide', `
                o
     o     o        o
   
          m
####              ######
`), P(2, 'stomp', `
      oo    oo
     ===   ===
  
    j    s    j
####################
`), P(2, 'ball', `
      ############
      ############
      ############
        o ^  ^ o
####################
`.replace('^  ^', 'ooooo'.slice(0, 4))), P(2, 'jump', `
      oo  *  oo
          
      ^  ===  ^
     ##       ##
####################
`), P(2, 'bounce', `
         o    o

         
     T   T    T
#####  ^^  ^^   ####
`.replace('#####  ^^  ^^   ####', '######  ##   #######')), P(2, 'jump', `
     oo    oo
     cc    cc
  
        cc
####             ####
`), P(3, 'spark', `
           oo
   
      p  p  
###################
`), P(3, 'ride', `
      o    o     o

      m         m
####   -      -    ####
`), P(3, 'glide', `
                  *
      o   o   o   

         m      m
####                  ######
`), P(3, 'ball', `
      BB  BB  BB
      BB  BB  BB
      BB  BB  BB
      BBs BBs BB
#####################
`), P(3, 'jump', `
       o   o   o
       #   #   #
   ^   #   #   #
#######   #   #   ######
`.replace('#######   #   #   ######', '#######^^^#^^^#^^^######')), P(3, 'spark', `
           X
           X   oo
       ==  X
           X
      p  L X  s
#####################
`), P(3, 'bounce', `
      o   oo   o  *
             
        m     m
      T    T    T
####   ##   ##   ######
`.replace('####   ##   ##   ######', '####  ### ### ###  ####')),
];

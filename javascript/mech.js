class MechController{
    
    constructor(canvas, sprites){
        this.side_pad = 5;
        this.speed = 4;
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.sprites = new Image();
        this.sprites.src = sprites;
        this.sprite_i = 0;
        this.heading = 1;
        this.x = 0;
        this.y = 0;
        this.vx = 2;
        this.vy = 0;
        this.level=null;
        this.grounded=false;
        this.t = 0;
        this.pressed_before=false;
        this.input_mappings={
            release:[],
            press:[],
            hold:[],
            free:[]
        }
        this.animations={
            idle:{
                tpf: 10,
                nframes: 2,
                frames: [0,1]
            },
            walk:{
                tpf: 5,
                nframes: 2,
                frames: [3,4]
            }
        }
    }
    

    set_controls(trigger_commands){
        this.input_mappings = trigger_commands;
        console.log("new controls");
        console.dir(this.input_mappings);
    }

    draw(){
        this.choose_sprite();
        this.ctx.drawImage(this.sprites,
            16-16*this.heading, this.sprite_i * 32,32,32,
            this.x, this.y, 32, 32);
        this.shedule_background_redraws();
    }
    
    set_level(level){
        this.level = level;
        this.reset();
        //this.draw();
    }

    reset(){
        let r,c;
        [r,c] = this.level.get_start_pos();
        this.x = c*32;
        this.y = r*32;
        this.vx = 0;
        this.vy = 0;
        this.pressed_before = false;
    }
    
    shedule_background_redraws(){
        let c = Math.floor((this.x)/32);
        let r = Math.floor((this.y)/32);
        this.level.schedule_redraw(r,c);
        this.level.schedule_redraw(r,c+1);
        this.level.schedule_redraw(r+1,c);
        this.level.schedule_redraw(r+1,c+1);
    }
    
    jump(){
        //console.log("attempting jump.", this.grounded)
        if (this.grounded){
            //console.log("seting vertical velocity.")
            this.vy=-11;
            this.grounded=false;
        }
    }
    
    handle_step(label){
        switch (label){
            case "turn":
                this.heading = -this.heading;
                break;
            case "walk":
                this.vx = this.speed;
                break;
            case "jump":
                this.jump();
                break;
            default:
                //console.log("unknown step label ", label);
        }
    }
    
    handle_input_event(event){
        //console.log(event)
        if (! this.input_mappings[event]){
            //console.log("unknown input event", event);
        }else{
            let step;
            for (step of this.input_mappings[event]){
                //console.log(step)
                this.handle_step(step)
            }
        }
    }
    
    handle_input(){
        let pressed = this.level.isPressed();
        this.vx = 0;
        if (pressed){
            if (!this.pressed_before){
                this.handle_input_event("press");
            }
            this.handle_input_event("hold");
        }
        else if (!pressed){
            if (this.pressed_before){
                this.handle_input_event("release");
            }
            this.handle_input_event("free");
        }
        this.pressed_before = pressed;
    }
    
    tick(){
        this.handle_input();
        this.move();
        ++ this.t;
    }
    
    choose_sprite(){
        let anim;
        if (this.vx > 0){
            anim = this.animations.walk
        }else{
            anim = this.animations.idle
        }
        let anim_frame = Math.trunc(this.t/anim.tpf)%anim.nframes;
        this.sprite_i = anim.frames[anim_frame]
        //console.dir(anim);
        //console.log(anim_frame, this.sprite_i);
    }
    
    move(){
        this.vy++;
        let y = this.y + this.vy;
        {
            let c1 = Math.floor((this.x+this.side_pad+1)/32)
            let c2 = Math.floor((this.x+32-this.side_pad-1)/32)
            if (this.vy > 0){
                let r = Math.floor((y+32)/32);
                let s1 = this.level.solid_status(r, c1);
                let s2 = this.level.solid_status(r, c2);
                if (s1==1 || s2==1){
                    //console.log(`standing on ground ${r}`);
                    this.grounded=true;
                    this.vy = 0;
                    y = (r-1)*32;
                }
            }else if (this.vy < 0){
                let r = Math.floor((y+5)/32);
                let s1 = this.level.solid_status(r, c1);
                let s2 = this.level.solid_status(r, c2);
                if (s1==1 || s2==1){
                    this.vy = 0;
                    y = (r)*32 + 27;
                }
            }
        }
        let x = this.x + this.heading*this.vx;
        {
            let r1 = Math.floor((y+5)/32)
            let r2 = Math.floor((y+31)/32)
            if (this.vx > 0){
                let c = Math.floor((x+16+this.heading*(16-this.side_pad))/32);
                let s1 = this.level.solid_status(r1, c);
                let s2 = this.level.solid_status(r2, c);
                if (s1==1 || s2==1){
                    x = (c-this.heading)*32+this.heading*this.side_pad;
                }
            }
        }
        this.y = y;
        this.x = x;
    }
    
}

class GameController{
    constructor(container, worldCanvas, wiresCanvas, driverCanvas, driverBoard, worldWrapper, tileset){
        console.log("game is starting");
        this.container = container;
        this.worldCanvas = worldCanvas;
        this.wiresCanvas = wiresCanvas;
        this.driverCanvas = driverCanvas;
        this.driverBoard = driverBoard;
        this.worldWrapper = worldWrapper;
        this.level_id = null;
        this.levelController = new LevelController(worldCanvas, tileset, this);
        this.driver = new DriverChicken(this.levelController, this.driverCanvas, "img/chicken-button.png");
        this.wireController = new WiringManager(wiresCanvas, this.driver);
        this.mech = new MechController(worldCanvas, "img/mech-sprites.png", this.wireController);
        this.setup_listeners();
    }

    link_menu(menu){
        this.menu = menu;
    }

    activate(){
        this.running = window.setInterval(()=>this.tick(), 30)
        this.start_listeners();
        this.levelActive = true;
        this.activate_board();
        this.container.style.display = "block";
    }

    deactivate(){
        if(this.running) window.clearInterval(this.running);
        this.running = null;
        this.stop_listeners
        this.container.style.display = "none";
    }

    setup_listeners(){

        this.worldDownListener = (e)=>{
            this.levelController.button_pressed = true;
            this.activate_level();
            e.preventDefault()
        }
        this.keyDownListener = (e)=>{
            if (e.key == " "){
                this.worldDownListener(e);
            }
        }
        this.worldUpListener = (e)=>{
            this.levelController.button_pressed = false;
            this.activate_level(e);
        }
        this.keyUpListener = (e)=>{
            if (e.key == " "){
                this.worldUpListener();
                e.preventDefault()
            }
        }
        this.boardDownListener = ()=>{
            this.activate_board();
        }
        this.wireMoveListener = (e)=>{
            this.wireController.handle_ptrmove(e.x, e.y);
            e.preventDefault();
        }
        this.wireDownListener = (e)=>{
            this.wireController.handle_ptrdown(e.x, e.y);
            e.preventDefault();
        };
        this.wireUpListener = (e)=>{
            this.wireController.handle_ptrup(e.x, e.y);
            e.preventDefault();
        };
    }

    start_listeners(){
        this.worldWrapper.addEventListener("pointerdown", this.worldDownListener);
        window.addEventListener("keydown", this.keyDownListener);
        this.worldWrapper.addEventListener("pointerup", this.worldUpListener);
        window.addEventListener("keyup", this.keyUpListener);
        this.driverBoard.addEventListener("pointerdown", this.boardDownListener);
        this.wiresCanvas.addEventListener("pointerdown", this.wireDownListener);
        this.wiresCanvas.addEventListener("pointerup", this.wireUpListener);
        this.wiresCanvas.addEventListener("pointermove", this.wireMoveListener);
        console.log("listening for events");
    }

    stop_listeners(){
        this.worldWrapper.removeEventListener("pointerdown", this.worldDownListener);
        window.removeEventListener("keydown", this.keyDownListener);
        this.worldWrapper.removeEventListener("pointerup", this.worldUpListener);
        window.removeEventListener("keyup", this.keyUpListener);
        this.driverBoard.removeEventListener("pointerdown", this.boardDownListener);
        this.wiresCanvas.removeEventListener("pointerdown", this.wireDownListener);
        this.wiresCanvas.removeEventListener("pointerup", this.wireUpListener);
        this.wiresCanvas.removeEventListener("pointermove", this.wireMoveListener);
        console.log("not listening for events");
    }

    activate_board(){
        if (this.levelActive){
            this.levelActive = false;
            this.worldWrapper.classList.add("unfocus");
            this.driverBoard.classList.add("focus");
            this.driverBoard.classList.remove("half-focus")
            this.levelController.stop();
        }
    }

    activate_level(){
        if (!this.levelActive){
            this.levelActive = true;
            this.worldWrapper.classList.remove("unfocus");
            this.driverBoard.classList.remove("focus");
            this.driverBoard.classList.remove("half-focus");
            this.levelController.start();
            let controls = this.wireController.get_trigger_commands();
            this.mech.set_controls(controls);
            this.driver.reset();
        }
    }

    win_level(){
        this.stop_listeners();
        this.driverBoard.classList.add("half-focus");
        this.driver.win();
        this.mech.win();
        this.menu.mark_won(this.level_id);
        setTimeout(()=>{
            this.deactivate()
            this.menu.show();
        }, 3500)
    }

    lose_round(){
        this.driver.lose();
        this.driverBoard.classList.add("half-focus");
        this.worldCanvas.classList.add("unfocus");
        setTimeout(()=>{
            this.activate_board();
        }, 1500);
    }

    load_level(label, level_id){
        this.level_id = level_id;
        let address = `levels/${label}.json`;
        
        fetch(address)
            .then(response => {
                if (!response.ok){
                    console.error("level not found!", address);
                }else{
                    response.text().then(raw_level =>{
                        let level_data = JSON.parse(raw_level);
                        this.levelController.load_level(level_data.level, this.mech);
                        console.log("wire controller commands getting set")
                        console.dir(level_data.wiring)
                        this.wireController.set_triggers_and_commands(level_data.wiring);
                        this.driver.reset();
                        //this.wireController.start();
                        this.activate()
                    })
                }
            });
    }

    tick(){
        if (this.levelActive){
            this.levelController.tick();
        }
        this.levelController.draw();
        this.wireController.draw();
        this.driver.draw();
    }
}
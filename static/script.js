// BUG 7: console.log left in production
console.log("Debugging...");

// BUG 8: Undefined variable
function greet() {
    console.log(message);
}

// BUG 9: Syntax issue
function test() {
    if(true) {
        console.log("Hello")
    }
}
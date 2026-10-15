import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
Deque<String>prefix=new ArrayDeque<>();Deque<Integer>counts=new ArrayDeque<>();String current="";int n=0;for(char c:str(d.get("encoded")).toCharArray()){if(c>='0'&&c<='9')n=n*10+c-'0';else if(c=='['){prefix.push(current);counts.push(n);current="";n=0;}else if(c==']')current=prefix.pop()+current.repeat(counts.pop());else current+=c;}return current;
    }
}

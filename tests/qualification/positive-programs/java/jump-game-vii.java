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
String s=str(d.get("s"));int min=(int)num(d.get("minJump")),max=(int)num(d.get("maxJump")),active=0;boolean[] reachable=new boolean[s.length()];reachable[0]=true;for(int i=1;i<s.length();i++){if(i>=min&&reachable[i-min])active++;if(i>max&&reachable[i-max-1])active--;reachable[i]=s.charAt(i)=='0'&&active>0;}return reachable[s.length()-1];
    }
}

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
String s=str(d.get("digits"));List<Object> out=new ArrayList<>();List<String> path=new ArrayList<>();class DFS{void go(int i){int rem=4-path.size(),len=s.length()-i;if(len<rem||len>3*rem)return;if(rem==0){out.add(String.join(".",path));return;}for(int size=1;size<=3&&i+size<=s.length();size++){String piece=s.substring(i,i+size);if(size>1&&piece.charAt(0)=='0'||Integer.parseInt(piece)>255)continue;path.add(piece);go(i+size);path.remove(path.size()-1);}}}new DFS().go(0);return out;
    }
}
